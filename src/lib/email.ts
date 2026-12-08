import "server-only";

import { formatPrice } from "./format";
import { absoluteUrl, site } from "./site";
import type { Currency, Locale } from "./types";

/** Send an email through Resend. Logs and skips when RESEND_API_KEY is not set. */
export async function sendEmail(opts: { to: string; subject: string; html: string; replyTo?: string }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (!key || !from) {
    console.warn(`[email] RESEND_API_KEY / RESEND_FROM_EMAIL not set; skipped "${opts.subject}" to ${opts.to}`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [opts.to], subject: opts.subject, html: opts.html, reply_to: opts.replyTo }),
  });
  if (!res.ok) console.error("[email] Resend error", res.status, await res.text());
  return res.ok;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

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
  total: number;
  lines: { name: string; size: string; quantity: number; unitPrice: number; editionNumbers?: number[] | null }[];
}

export function orderConfirmationEmail(o: OrderEmailData) {
  const ar = o.locale === "ar";
  const money = (n: number) => formatPrice(n, o.currency, o.locale);
  const link = absoluteUrl(`/${o.locale}/checkout/success?order=${encodeURIComponent(o.orderNumber)}&token=${o.publicToken}`);
  const L = ar
    ? { subject: `تم استلام طلبك ${o.orderNumber} — VAYRO`, hi: `أهلاً ${esc(o.fullName)}،`, body: "شكراً لانضمامك إلى الحركة. استلمنا طلبك وسنرسل لك رسالة عند شحنه.", cod: "الدفع عند الاستلام: جهّز المبلغ للمندوب.", sub: "المجموع الفرعي", ship: "الشحن", total: "الإجمالي", view: "عرض الطلب", ed: "رقم القطعة" }
    : { subject: `Order ${o.orderNumber} confirmed — VAYRO`, hi: `Hi ${esc(o.fullName)},`, body: "Thank you for joining the movement. We've got your order and will email you when it ships.", cod: "Cash on delivery: please have the amount ready for the courier.", sub: "Subtotal", ship: "Shipping", total: "Total", view: "View your order", ed: "Edition no." };
  const rows = o.lines
    .map(
      (l) => `<tr><td style="padding:8px 0;color:#EDEDED">${esc(l.name)} · ${esc(l.size)} × ${l.quantity}${
        l.editionNumbers?.length ? `<br><span style="color:#9A9CA3;font-size:12px">${L.ed} ${l.editionNumbers.join(", ")}</span>` : ""
      }</td><td style="padding:8px 0;text-align:${ar ? "left" : "right"};color:#EDEDED">${money(l.unitPrice * l.quantity)}</td></tr>`,
    )
    .join("");
  const html = `<!doctype html><html dir="${ar ? "rtl" : "ltr"}"><body style="margin:0;background:#0A0A0B;font-family:Inter,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0B;padding:40px 16px"><tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%">
<tr><td style="color:#C9CBD1;font-size:22px;letter-spacing:8px;padding-bottom:4px">VAYRO</td></tr>
<tr><td style="color:#9A9CA3;font-size:11px;letter-spacing:4px;padding-bottom:32px">STRONGER TOGETHER</td></tr>
<tr><td style="color:#EDEDED;font-size:16px;padding-bottom:12px">${L.hi}</td></tr>
<tr><td style="color:#C9CBD1;font-size:14px;line-height:1.6;padding-bottom:24px">${L.body}${o.method === "cod" ? `<br><br>${L.cod}` : ""}</td></tr>
<tr><td style="color:#9A9CA3;font-size:12px;letter-spacing:3px;padding-bottom:8px;border-bottom:1px solid #2B2B30">${esc(o.orderNumber)}</td></tr>
<tr><td><table width="100%" style="font-size:14px">${rows}
<tr><td style="padding-top:16px;border-top:1px solid #2B2B30;color:#9A9CA3">${L.sub}</td><td style="padding-top:16px;border-top:1px solid #2B2B30;text-align:${ar ? "left" : "right"};color:#9A9CA3">${money(o.subtotal)}</td></tr>
<tr><td style="color:#9A9CA3">${L.ship}</td><td style="text-align:${ar ? "left" : "right"};color:#9A9CA3">${money(o.shipping)}</td></tr>
<tr><td style="padding-top:8px;color:#EDEDED;font-weight:bold">${L.total}</td><td style="padding-top:8px;text-align:${ar ? "left" : "right"};color:#EDEDED;font-weight:bold">${money(o.total)}</td></tr>
</table></td></tr>
<tr><td style="padding-top:32px"><a href="${link}" style="display:inline-block;border:1px solid #C9CBD1;color:#EDEDED;text-decoration:none;padding:12px 24px;font-size:12px;letter-spacing:3px">${L.view}</a></td></tr>
<tr><td style="padding-top:40px;color:#6E7077;font-size:11px">${site.name} · Cairo</td></tr>
</table></td></tr></table></body></html>`;
  return { subject: L.subject, html };
}
