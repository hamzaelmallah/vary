import { NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { getAdminSupabase } from "@/lib/supabase/server";

const Body = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email().max(200),
  orderNumber: z.string().trim().max(40).optional().default(""),
  message: z.string().trim().min(5).max(4000),
  // Honeypot: real people leave this empty.
  company: z.string().max(0).optional().default(""),
});

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "validation" }, { status: 400 });
  const b = parsed.data;
  const db = getAdminSupabase();
  const to = process.env.CONTACT_TO_EMAIL;
  if (!db && !to) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  if (db) await db.from("contact_messages").insert({ name: b.name, email: b.email, order_number: b.orderNumber || null, message: b.message });
  if (to) {
    await sendEmail({
      to,
      replyTo: b.email,
      subject: `VAYRO contact: ${b.name}${b.orderNumber ? ` (${b.orderNumber})` : ""}`,
      html: `<p><b>${esc(b.name)}</b> &lt;${esc(b.email)}&gt;</p><p>Order: ${esc(b.orderNumber || "-")}</p><p style="white-space:pre-wrap">${esc(b.message)}</p>`,
    });
  }
  return NextResponse.json({ ok: true });
}
