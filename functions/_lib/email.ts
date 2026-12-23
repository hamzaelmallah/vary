import { formatPrice } from "../../src/lib/format";
import type { Currency, Locale } from "../../src/lib/types";
import { absoluteUrl, env } from "./env";

export interface Email {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
  /** One-click unsubscribe link (marketing emails). Also sent as the List-Unsubscribe header. */
  unsubscribe?: string;
}

const payload = (from: string, e: Email) => ({
  from,
  to: [e.to],
  subject: e.subject,
  html: e.html,
  reply_to: e.replyTo,
  ...(e.unsubscribe ? { headers: { "List-Unsubscribe": `<${e.unsubscribe}>` } } : {}),
});

function keys() {
  const key = env().RESEND_API_KEY;
  const from = env().RESEND_FROM_EMAIL;
  return key && from ? { key, from } : null;
}

/** True once Resend is set up (RESEND_API_KEY + RESEND_FROM_EMAIL). Without it, every email is skipped. */
export const emailConfigured = () => keys() !== null;

/** Send an email through Resend. Logs and skips when RESEND_API_KEY is not set. */
export async function sendEmail(opts: Email): Promise<boolean> {
  const k = keys();
  if (!k) {
    console.warn(`[email] RESEND_API_KEY / RESEND_FROM_EMAIL not set; skipped "${opts.subject}"`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${k.key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload(k.from, opts)),
  });
  if (!res.ok) console.error("[email] Resend error", res.status, await res.text());
  return res.ok;
}

/** Send up to 100 emails in one request (Resend batch). Returns how many were accepted. */
export async function sendBatch(emails: Email[]): Promise<number> {
  const k = keys();
  if (!k || emails.length === 0) return 0;
  let sent = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const chunk = emails.slice(i, i + 100);
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { Authorization: `Bearer ${k.key}`, "Content-Type": "application/json" },
      body: JSON.stringify(chunk.map((e) => payload(k.from, e))),
    });
    if (res.ok) sent += chunk.length;
    else console.error("[email] Resend batch error", res.status, await res.text());
  }
  return sent;
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* ---------- one look for every email: dark, silver, VAYRO ---------- */

function layout(locale: Locale, body: string, footer = ""): string {
  const ar = locale === "ar";
  return `<!doctype html><html dir="${ar ? "rtl" : "ltr"}" lang="${locale}"><body style="margin:0;background:#0A0A0B;font-family:Inter,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0B;padding:40px 16px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;text-align:${ar ? "right" : "left"}">
<tr><td style="color:#C9CBD1;font-size:22px;letter-spacing:8px;padding-bottom:4px" dir="ltr" align="${ar ? "right" : "left"}">VAYRO</td></tr>
<tr><td style="color:#9A9CA3;font-size:11px;letter-spacing:4px;padding-bottom:32px">${ar ? "أقوى معاً" : "STRONGER TOGETHER"}</td></tr>
${body}
<tr><td style="padding-top:40px;color:#6E7077;font-size:11px;line-height:1.6">VAYRO · ${ar ? "القاهرة" : "Cairo"}${footer ? `<br>${footer}` : ""}</td></tr>
</table></td></tr></table></body></html>`;
}

const p = (html: string) => `<tr><td style="color:#C9CBD1;font-size:14px;line-height:1.6;padding-bottom:20px">${html}</td></tr>`;
const hi = (text: string) => `<tr><td style="color:#EDEDED;font-size:16px;padding-bottom:12px">${text}</td></tr>`;
const button = (href: string, label: string) =>
  `<tr><td style="padding-top:12px;padding-bottom:8px"><a href="${href}" style="display:inline-block;background:#EDEDED;color:#0A0A0B;text-decoration:none;padding:14px 28px;font-size:12px;letter-spacing:3px">${label}</a></td></tr>`;
const unsubFooter = (locale: Locale, href: string) =>
  `<a href="${href}" style="color:#6E7077">${locale === "ar" ? "إلغاء الاشتراك" : "Unsubscribe"}</a>`;

function productGrid(items: { name: string; image?: string | null; href: string; note?: string }[]): string {
  const cells = items
    .slice(0, 3)
    .map(
      (i) => `<td width="33%" valign="top" style="padding:4px"><a href="${i.href}" style="color:#EDEDED;text-decoration:none;font-size:12px">
${i.image ? `<img src="${absoluteUrl(i.image)}" alt="" width="170" style="display:block;width:100%;max-width:170px;height:auto;background:#17171A;margin-bottom:8px">` : ""}${esc(i.name)}${i.note ? `<br><span style="color:#9A9CA3">${esc(i.note)}</span>` : ""}</a></td>`,
    )
    .join("");
  return `<tr><td style="padding-bottom:16px"><table width="100%" cellpadding="0" cellspacing="0"><tr>${cells}</tr></table></td></tr>`;
}

/* ---------- order confirmation ---------- */

export interface OrderEmailData {
  orderNumber: string;
  publicToken: string;
  locale: Locale;
  currency: Currency;
  fullName: string;
  email: string;
  method: string;
  subtotal: number;
  shipping: number;
  discount?: number;
  promoCode?: string | null;
  total: number;
  lines: { name: string; size: string; quantity: number; unitPrice: number; editionNumbers?: number[] | null }[];
}

export const orderLink = (locale: Locale, number: string, token: string) =>
  absoluteUrl(`/${locale}/checkout/success?order=${encodeURIComponent(number)}&token=${token}`);

export function orderConfirmationEmail(o: OrderEmailData) {
  const ar = o.locale === "ar";
  const money = (n: number) => formatPrice(n, o.currency, o.locale);
  const link = orderLink(o.locale, o.orderNumber, o.publicToken);
  const L = ar
    ? { subject: `تم استلام طلبك ${o.orderNumber} — VAYRO`, hi: `أهلاً ${esc(o.fullName)}،`, body: "شكراً لانضمامك إلى الحركة. استلمنا طلبك وسنرسل لك رسالة عند شحنه.", cod: "الدفع عند الاستلام: جهّز المبلغ للمندوب. قد نتصل بك أو نراسلك على واتساب لتأكيد الطلب.", sub: "المجموع الفرعي", disc: "الخصم", ship: "الشحن", total: "الإجمالي", view: "عرض الطلب", ed: "رقم القطعة" }
    : { subject: `Order ${o.orderNumber} confirmed — VAYRO`, hi: `Hi ${esc(o.fullName)},`, body: "Thank you for joining the movement. We've got your order and will email you when it ships.", cod: "Cash on delivery: please have the amount ready for the courier. We may call or WhatsApp you to confirm the order.", sub: "Subtotal", disc: "Discount", ship: "Shipping", total: "Total", view: "View your order", ed: "Edition no." };
  const end = ar ? "left" : "right";
  const rows = o.lines
    .map(
      (l) => `<tr><td style="padding:8px 0;color:#EDEDED">${esc(l.name)} · ${esc(l.size)} × ${l.quantity}${
        l.editionNumbers?.length ? `<br><span style="color:#9A9CA3;font-size:12px">${L.ed} ${l.editionNumbers.join(", ")}</span>` : ""
      }</td><td style="padding:8px 0;text-align:${end};color:#EDEDED">${money(l.unitPrice * l.quantity)}</td></tr>`,
    )
    .join("");
  const row = (label: string, value: string, style = "color:#9A9CA3") => `<tr><td style="${style}">${label}</td><td style="text-align:${end};${style}">${value}</td></tr>`;
  const body = `${hi(L.hi)}${p(`${L.body}${o.method === "cod" ? `<br><br>${L.cod}` : ""}`)}
<tr><td style="color:#9A9CA3;font-size:12px;letter-spacing:3px;padding-bottom:8px;border-bottom:1px solid #2B2B30">${esc(o.orderNumber)}</td></tr>
<tr><td><table width="100%" style="font-size:14px">${rows}
<tr><td style="padding-top:16px;border-top:1px solid #2B2B30;color:#9A9CA3">${L.sub}</td><td style="padding-top:16px;border-top:1px solid #2B2B30;text-align:${end};color:#9A9CA3">${money(o.subtotal)}</td></tr>
${o.discount && o.discount > 0 ? row(`${L.disc}${o.promoCode ? ` (${esc(o.promoCode)})` : ""}`, `−${money(o.discount)}`) : ""}
${row(L.ship, money(o.shipping))}
${row(L.total, money(o.total), "padding-top:8px;color:#EDEDED;font-weight:bold")}
</table></td></tr>
${button(link, L.view)}`;
  return { subject: L.subject, html: layout(o.locale, body) };
}

/* ---------- shipped ---------- */

export function shippedEmail(o: { locale: Locale; fullName: string; orderNumber: string; publicToken: string; trackingNumber?: string | null; trackingUrl?: string | null; method: string; total: number; currency: Currency }) {
  const ar = o.locale === "ar";
  const link = orderLink(o.locale, o.orderNumber, o.publicToken);
  const money = formatPrice(o.total, o.currency, o.locale);
  const subject = ar ? `طلبك ${o.orderNumber} في الطريق إليك` : `Your order ${o.orderNumber} is on its way`;
  const track = o.trackingNumber ? (ar ? `رقم التتبع: <span dir="ltr">${esc(o.trackingNumber)}</span>` : `Tracking number: ${esc(o.trackingNumber)}`) : "";
  const body = `${hi(ar ? `أهلاً ${esc(o.fullName)}،` : `Hi ${esc(o.fullName)},`)}
${p(ar ? "طلبك خرج من المخزن ومع شركة الشحن الآن." : "Your order has left our warehouse and is with the courier.")}
${o.method === "cod" ? p(ar ? `الدفع عند الاستلام: جهّز ${money} للمندوب.` : `Cash on delivery: please have ${money} ready for the courier.`) : ""}
${track ? p(track) : ""}
${o.trackingUrl ? button(o.trackingUrl, ar ? "تتبّع الشحنة" : "Track your parcel") : button(link, ar ? "عرض الطلب" : "View your order")}`;
  return { subject, html: layout(o.locale, body) };
}

/* ---------- drops ---------- */

export function dropLiveEmail(o: { locale: Locale; dropName: string; href: string; early: boolean; unsubscribe?: string; products: { name: string; image?: string | null; href: string }[] }) {
  const ar = o.locale === "ar";
  const subject = o.early
    ? ar ? `وصولك المبكر بدأ: ${o.dropName}` : `Your early access is open: ${o.dropName}`
    : ar ? `${o.dropName} متاح الآن` : `${o.dropName} is live`;
  const text = o.early
    ? ar ? "بصفتك عضواً في VAYRO، يمكنك الشراء الآن قبل الجميع بـ٢٤ ساعة. القطع مرقّمة ولن يُعاد إنتاجها." : "As a VAYRO Member you can buy now, 24 hours before everyone else. Every piece is numbered and won't be restocked."
    : ar ? "الإصدار الذي طلبت أن نذكّرك به متاح الآن. الكميات محدودة ومرقّمة، ولن يُعاد إنتاجها." : "The drop you asked us to remind you about is live now. Quantities are limited and numbered, and they won't be restocked.";
  const body = `${hi(esc(o.dropName))}${p(text)}${productGrid(o.products)}${button(o.href, ar ? "تسوّق الإصدار" : "Shop the drop")}`;
  return { subject, html: layout(o.locale, body, o.unsubscribe ? unsubFooter(o.locale, o.unsubscribe) : "") };
}

/* ---------- back in stock ---------- */

export function restockEmail(o: { locale: Locale; productName: string; size?: string | null; image?: string | null; href: string }) {
  const ar = o.locale === "ar";
  const subject = ar ? `عاد للمخزون: ${o.productName}` : `Back in stock: ${o.productName}`;
  const size = o.size ? (ar ? ` بمقاس ${esc(o.size)}` : ` in ${esc(o.size)}`) : "";
  const body = `${hi(esc(o.productName))}${p(ar ? `القطعة التي طلبتها${size} عادت. الكمية قليلة، فلا تتأخر.` : `The piece you asked about is back${size}. There aren't many, so don't wait too long.`)}${
    o.image ? `<tr><td style="padding-bottom:16px"><img src="${absoluteUrl(o.image)}" alt="" width="240" style="display:block;max-width:240px;width:100%;height:auto"></td></tr>` : ""
  }${button(o.href, ar ? "اشترِ الآن" : "Shop now")}`;
  return { subject, html: layout(o.locale, body) };
}

/* ---------- you left something behind ---------- */

export function abandonedEmail(o: { locale: Locale; href: string; unsubscribe: string; items: { name: string; image?: string | null; href: string; note?: string }[] }) {
  const ar = o.locale === "ar";
  const subject = ar ? "تركت شيئاً في حقيبتك" : "You left something in your bag";
  const body = `${hi(ar ? "حقيبتك ما زالت هنا." : "Your bag is still here.")}${p(
    ar ? "حفظنا القطع التي اخترتها. القطع المرقّمة لا تُحجز، فإذا أردتها أكمل طلبك قبل أن تنفد." : "We saved the pieces you picked. Numbered pieces aren't held for anyone, so if you want them, finish your order before they're gone.",
  )}${productGrid(o.items)}${button(o.href, ar ? "أكمل طلبك" : "Finish your order")}`;
  return { subject, html: layout(o.locale, body, unsubFooter(o.locale, o.unsubscribe)) };
}

/* ---------- how did it fit? ---------- */

export function reviewRequestEmail(o: { locale: Locale; fullName: string; items: { name: string; image?: string | null; href: string }[] }) {
  const ar = o.locale === "ar";
  const subject = ar ? "كيف كان المقاس؟" : "How did it fit?";
  const body = `${hi(ar ? `أهلاً ${esc(o.fullName)}،` : `Hi ${esc(o.fullName)},`)}${p(
    ar ? "نتمنى أن تكون القطع أعجبتك. دقيقة واحدة منك تساعد الشخص التالي على اختيار مقاسه: هل كان المقاس صغيراً أم مضبوطاً أم كبيراً؟" : "We hope you're training in it already. One minute from you helps the next person pick their size: did it run small, true to size, or large?",
  )}${productGrid(o.items)}`;
  return { subject, html: layout(o.locale, body) };
}
