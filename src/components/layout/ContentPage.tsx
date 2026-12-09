import { SilverLines } from "@/components/brand/Logo";
import type { ContentPage as Page } from "@/content/pages";
import { useTranslations } from "@/i18n";
import { t as tr } from "@/lib/format";
import type { Locale } from "@/lib/types";

/** Renders a page from src/content/pages.ts. In development, sections still marked TODO show a small badge. */
export function ContentPage({ page, locale, faq = false, children }: { page: Page; locale: Locale; faq?: boolean; children?: React.ReactNode }) {
  const dev = import.meta.env.DEV;
  const tc = useTranslations("common");
  return (
    <article className="pt-16">
      <header className="relative overflow-hidden border-b border-graphite">
        <SilverLines className="absolute inset-0 h-full w-full opacity-40" />
        <div className="relative mx-auto max-w-4xl px-4 py-20 sm:px-8 sm:py-28">
          <h1 className="display text-silver text-3xl sm:text-5xl">{tr(page.title, locale)}</h1>
          <p className="mt-6 max-w-2xl text-lg text-bone/80">{tr(page.intro, locale)}</p>
          {page.template && (
            <p role="note" className="mt-8 max-w-2xl border border-dashed border-[#ffb74d]/70 p-4 text-sm text-[#ffb74d]">
              {tc("templateNotice")}
            </p>
          )}
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-16 sm:px-8">
        {faq ? (
          <div className="divide-y divide-graphite border-y border-graphite">
            {page.sections.map((s) => (
              <details key={s.heading.en} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-base [&::-webkit-details-marker]:hidden">
                  <h2>{tr(s.heading, locale)}</h2>
                  <span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span>
                </summary>
                <div className="space-y-3 pb-6 text-bone/80">{s.body.map((b, i) => <p key={i}>{tr(b, locale)}</p>)}</div>
              </details>
            ))}
          </div>
        ) : (
          <div className="space-y-16">
            {page.sections.map((s, i) => (
              <section key={s.heading.en} className="grid gap-6 md:grid-cols-[120px_1fr]">
                <p className="font-display text-xs text-mute" dir="ltr">0{i + 1}</p>
                <div>
                  <h2 className="display text-lg sm:text-xl">{tr(s.heading, locale)}</h2>
                  {dev && s.todo && <p className="mt-2 inline-block border border-dashed border-[#ffb74d] px-2 py-1 text-[11px] text-[#ffb74d]">{s.todo}</p>}
                  <div className="mt-4 space-y-4 leading-relaxed text-bone/80">{s.body.map((b, j) => <p key={j}>{tr(b, locale)}</p>)}</div>
                </div>
              </section>
            ))}
          </div>
        )}
        {children}
      </div>
    </article>
  );
}
