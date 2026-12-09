import { Image } from "@/components/ui/Image";
import { useTranslations } from "@/i18n";
import { useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase.js";
import { usePrefs } from "@/components/layout/Preferences";
import { Link } from "@/i18n/navigation";
import { formatPrice, t as tr } from "@/lib/format";
import { EG_GOVERNORATES, REGIONS, US_STATES, shippingFor } from "@/lib/regions";
import { cartSubtotal, useCart } from "@/stores/cart";

export interface SavedAddress {
  id: string;
  label: string | null;
  full_name: string;
  phone: string;
  country: string;
  area: string;
  city: string;
  line1: string;
  line2: string | null;
  postal_code: string | null;
}

type Errors = Partial<Record<string, string>>;

const input =
  "w-full border border-graphite bg-transparent px-4 py-3.5 text-sm text-bone placeholder:text-mute/60 focus:border-silver focus:outline-none aria-[invalid=true]:border-danger";

export function CheckoutForm({ email: initialEmail, fullName: initialName, addresses, cancelled }: { email: string | null; fullName: string | null; addresses: SavedAddress[]; cancelled: boolean }) {
  const t = useTranslations("checkout");
  const tc = useTranslations("common");
  const tCart = useTranslations("cart");
  const { locale, region, currency, userId } = usePrefs();
  const { items, setQuantity } = useCart();
  const r = REGIONS[region];
  const saved = addresses.find((a) => a.country === region);

  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- cart is in localStorage
  useEffect(() => setMounted(true), []);

  const [f, setF] = useState({
    email: initialEmail ?? "",
    fullName: saved?.full_name ?? initialName ?? "",
    phone: saved?.phone ?? "",
    area: saved?.area ?? "",
    city: saved?.city ?? "",
    line1: saved?.line1 ?? "",
    line2: saved?.line2 ?? "",
    postalCode: saved?.postal_code ?? "",
    notes: "",
  });
  const [method, setMethod] = useState<"card" | "cod">(r.methods[0]);
  const [saveAddress, setSaveAddress] = useState(!saved);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending">("idle");
  const [message, setMessage] = useState<string | null>(cancelled ? tc("error") : null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const subtotal = cartSubtotal(items, currency);
  const shipping = shippingFor(region, f.area, subtotal);
  const total = subtotal + shipping;

  const methods = useMemo(() => r.methods, [r.methods]);
  if (!methods.includes(method)) setMethod(methods[0]);

  function validate(): Errors {
    const e: Errors = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "invalid";
    if (f.fullName.trim().length < 3) e.fullName = "invalid";
    if (f.phone.replace(/\D/g, "").length < 8) e.phone = "invalid";
    if (!f.area) e.area = "invalid";
    if (f.city.trim().length < 2) e.city = "invalid";
    if (f.line1.trim().length < 4) e.line1 = "invalid";
    if (region === "US" && !/^\d{5}(-\d{4})?$/.test(f.postalCode)) e.postalCode = "invalid";
    return e;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) {
      setMessage(t("errorValidation"));
      document.querySelector<HTMLElement>("[aria-invalid='true']")?.focus();
      return;
    }
    setStatus("sending");
    setMessage(null);
    // Signed-in shoppers send their session so the order is saved to their account.
    const session = userId ? (await (await getSupabase())?.auth.getSession())?.data.session : null;
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}) },
      body: JSON.stringify({
        locale,
        region,
        method,
        saveAddress: Boolean(userId && saveAddress),
        customer: { email: f.email, fullName: f.fullName, phone: f.phone },
        address: { area: f.area, city: f.city, line1: f.line1, line2: f.line2, postalCode: f.postalCode, country: region },
        notes: f.notes,
        items: items.map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
      }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { url?: string; error?: string; productId?: string; size?: string; available?: number } | null;
    if (res?.ok && data?.url) {
      window.location.assign(data.url);
      return;
    }
    setStatus("idle");
    const item = items.find((i) => i.productId === data?.productId);
    const name = item ? `${tr(item.name, locale)} (${item.size})` : "";
    if (data?.error === "out_of_stock" && item) {
      setQuantity(item.productId, item.size, data.available ?? 0);
      setMessage(t("errorStock", { item: name }));
    } else if (data?.error === "not_configured") setMessage(t("errorNotConfigured"));
    else if (data?.error === "not_released") setMessage(t("errorNotReleased", { item: name }));
    else if (data?.error === "validation") setMessage(t("errorValidation"));
    else setMessage(tc("error"));
  }

  if (!mounted) return <p className="py-24 text-center text-mute">{tc("loading")}</p>;
  if (items.length === 0)
    return (
      <div className="py-24 text-center">
        <p className="text-mute">{t("empty")}</p>
        <Link href="/shop" className="mt-6 inline-block border border-silver px-8 py-3 text-xs tracking-[0.3em] uppercase">{tCart("emptyCta")}</Link>
      </div>
    );

  const field = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={`co-${k}`} className="mb-2 block text-xs text-mute">{label}</label>
      <input id={`co-${k}`} className={input} value={f[k]} onChange={set(k)} aria-invalid={Boolean(errors[k])} {...props} />
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-12 lg:grid-cols-12 lg:gap-16">
      <div className="space-y-12 lg:col-span-7">
        <section aria-labelledby="co-contact" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="co-contact" className="label">{t("contact")}</h2>
            {!userId && (
              <p className="text-xs text-mute">
                {t("haveAccount")} <Link href="/login?next=/checkout" className="text-bone underline underline-offset-4">{tc("signIn")}</Link>
              </p>
            )}
          </div>
          {!userId && <p className="text-xs text-mute">{t("guest")}</p>}
          {field("email", tc("email"), { type: "email", autoComplete: "email", dir: "ltr", required: true })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("fullName", t("fullName"), { autoComplete: "name", required: true })}
            {field("phone", t("phone"), { type: "tel", autoComplete: "tel", dir: "ltr", required: true, placeholder: region === "EG" ? "+20 10 0000 0000" : "+1 555 000 0000" })}
          </div>
        </section>

        <section aria-labelledby="co-address" className="space-y-4">
          <h2 id="co-address" className="label">{t("address")}</h2>
          <p className="text-xs text-mute">{t("regionNote", { region: r.name[locale] })}</p>
          {field("line1", t("line1"), { autoComplete: "address-line1", required: true })}
          {field("line2", t("line2"), { autoComplete: "address-line2" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("city", t("city"), { autoComplete: "address-level2", required: true })}
            <div>
              <label htmlFor="co-area" className="mb-2 block text-xs text-mute">{region === "EG" ? t("governorate") : t("state")}</label>
              <select id="co-area" className={`${input} bg-ink`} value={f.area} onChange={set("area")} aria-invalid={Boolean(errors.area)} required autoComplete="address-level1">
                <option value="">{region === "EG" ? t("selectGovernorate") : t("selectState")}</option>
                {region === "EG"
                  ? EG_GOVERNORATES.map((g) => (
                      <option key={g.value} value={g.value}>{locale === "ar" ? g.ar : g.value}</option>
                    ))
                  : US_STATES.map(([code, name]) => (
                      <option key={code} value={code}>{name}</option>
                    ))}
              </select>
            </div>
          </div>
          {region === "US" && field("postalCode", t("zip"), { autoComplete: "postal-code", inputMode: "numeric", dir: "ltr", required: true })}
          <div>
            <label htmlFor="co-notes" className="mb-2 block text-xs text-mute">{t("notes")}</label>
            <textarea id="co-notes" rows={2} className={input} value={f.notes} onChange={set("notes")} />
          </div>
          {userId && (
            <label className="flex items-center gap-3 text-sm text-bone/85">
              <input type="checkbox" className="h-4 w-4 accent-[#C9CBD1]" checked={saveAddress} onChange={(e) => setSaveAddress(e.target.checked)} />
              {t("saveAddress")}
            </label>
          )}
        </section>

        <section aria-labelledby="co-pay" className="space-y-4">
          <h2 id="co-pay" className="label">{t("payment")}</h2>
          <div role="radiogroup" aria-labelledby="co-pay" className="space-y-3">
            {methods.map((m) => (
              <label key={m} className={`flex cursor-pointer items-start gap-4 border p-5 transition-colors ${method === m ? "border-silver" : "border-graphite hover:border-steel"}`}>
                <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="mt-1 accent-[#C9CBD1]" />
                <span>
                  <span className="block text-sm">{m === "cod" ? t("cod") : region === "EG" ? t("cardEg") : t("cardUs")}</span>
                  {m === "cod" && <span className="mt-1 block text-xs text-mute">{t("codNote")}</span>}
                </span>
              </label>
            ))}
          </div>
          <p className="text-xs text-mute">{t("secure")}</p>
        </section>
      </div>

      <aside className="lg:col-span-5" aria-labelledby="co-summary">
        <div className="border border-graphite bg-charcoal p-6 lg:sticky lg:top-24">
          <h2 id="co-summary" className="label mb-6">{t("summary")}</h2>
          <ul className="space-y-4">
            {items.map((i) => (
              <li key={`${i.productId}-${i.size}`} className="flex gap-4">
                <div className="relative h-20 w-16 shrink-0 overflow-hidden bg-graphite">
                  <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />
                  <span className="absolute end-0 top-0 bg-silver px-1.5 text-[10px] text-ink">{i.quantity}</span>
                </div>
                <div className="flex-1 text-sm">
                  <p>{tr(i.name, locale)}</p>
                  <p className="text-xs text-mute">{i.size}</p>
                </div>
                <p className="text-sm tabular-nums">{formatPrice((i.prices[currency] ?? 0) * i.quantity, currency, locale)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-6 space-y-2 border-t border-graphite pt-6 text-sm">
            <div className="flex justify-between"><dt className="text-mute">{t("subtotal")}</dt><dd className="tabular-nums">{formatPrice(subtotal, currency, locale)}</dd></div>
            <div className="flex justify-between"><dt className="text-mute">{t("shipping")}</dt><dd className="tabular-nums">{shipping === 0 ? t("free") : formatPrice(shipping, currency, locale)}</dd></div>
            <div className="flex justify-between border-t border-graphite pt-3 text-base"><dt>{t("total")}</dt><dd className="tabular-nums">{formatPrice(total, currency, locale)}</dd></div>
          </dl>
          <button type="submit" disabled={status === "sending"} className="mt-6 w-full bg-bone py-4 text-xs font-medium tracking-[0.35em] text-ink uppercase transition-colors hover:bg-silver disabled:opacity-60">
            {status === "sending" ? t("processing") : method === "cod" ? t("placeOrder") : t("payNow")}
          </button>
          <div aria-live="assertive">{message && <p role="alert" className="mt-4 text-sm text-danger">{message}</p>}</div>
        </div>
      </aside>
    </form>
  );
}
