import { createContext, useContext, useMemo } from "react";
import type { Locale } from "@/lib/types";

export type Messages = Record<string, unknown>;
type Values = Record<string, string | number>;

export const LOCALES: Locale[] = ["en", "ar"];
export const DEFAULT_LOCALE: Locale = "en";
export const isLocale = (v: unknown): v is Locale => v === "en" || v === "ar";

/** Load one language's messages (a separate small file per language). */
export async function loadMessages(locale: Locale): Promise<Messages> {
  const mod = locale === "ar" ? await import("./messages/ar.json") : await import("./messages/en.json");
  return mod.default as Messages;
}

/* ---------- tiny ICU formatter: {name} and {count, plural, =0 {…} one {…} other {…}} ---------- */

function findClose(s: string, from: number): number {
  let depth = 0;
  for (let i = from; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      if (depth === 0) return i;
      depth--;
    }
  }
  return -1;
}

function pluralForms(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  while (i < body.length) {
    const open = body.indexOf("{", i);
    if (open < 0) break;
    const key = body.slice(i, open).trim();
    const close = findClose(body, open + 1);
    out[key] = body.slice(open + 1, close);
    i = close + 1;
  }
  return out;
}

export function format(template: string, values: Values = {}, locale: Locale = "en"): string {
  let out = "";
  let i = 0;
  while (i < template.length) {
    const open = template.indexOf("{", i);
    if (open < 0) {
      out += template.slice(i);
      break;
    }
    out += template.slice(i, open);
    const close = findClose(template, open + 1);
    const inner = template.slice(open + 1, close);
    const parts = inner.split(",");
    const name = parts[0].trim();
    if (parts.length >= 3 && parts[1].trim() === "plural") {
      const n = Number(values[name] ?? 0);
      const forms = pluralForms(inner.slice(inner.indexOf(",", inner.indexOf(",") + 1) + 1));
      const cat = new Intl.PluralRules(locale === "ar" ? "ar-EG" : "en-US").select(n);
      const chosen = forms[`=${n}`] ?? forms[cat] ?? forms.other ?? "";
      const num = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US").format(n);
      out += format(chosen.replace(/#/g, num), values, locale);
    } else {
      out += name in values ? String(values[name]) : `{${name}}`;
    }
    i = close + 1;
  }
  return out;
}

/* ---------- React bindings (same shape as next-intl's hooks) ---------- */

interface I18n {
  locale: Locale;
  messages: Messages;
}
const Ctx = createContext<I18n | null>(null);

export function I18nProvider({ locale, messages, children }: I18n & { children: React.ReactNode }) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function lookup(messages: Messages, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), messages);
}

export interface Translator {
  (key: string, values?: Values): string;
  has: (key: string) => boolean;
}

export function useTranslations(namespace?: string): Translator {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTranslations must be used inside I18nProvider");
  const { messages, locale } = ctx;
  return useMemo(() => {
    const translate = (key: string, values?: Values) => {
      const full = namespace ? `${namespace}.${key}` : key;
      const v = lookup(messages, full);
      if (typeof v !== "string") {
        if (import.meta.env?.DEV) console.warn(`[i18n] missing "${full}" (${locale})`);
        return full;
      }
      return format(v, values, locale);
    };
    const has = (key: string) => typeof lookup(messages, namespace ? `${namespace}.${key}` : key) === "string";
    return Object.assign(translate, { has }) as Translator;
  }, [messages, locale, namespace]);
}

export function useLocale(): Locale {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLocale must be used inside I18nProvider");
  return ctx.locale;
}
