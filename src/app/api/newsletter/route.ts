import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase } from "@/lib/supabase/server";

const Body = z
  .object({
    email: z.email().max(200).optional(),
    whatsapp: z.string().trim().regex(/^\+?[\d\s-]{8,20}$/).optional(),
    locale: z.enum(["en", "ar"]).default("en"),
    region: z.string().max(4).default("EG"),
    source: z.string().max(40).default("site"),
  })
  .refine((b) => b.email || b.whatsapp, "email or whatsapp required");

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "validation" }, { status: 400 });
  const db = getAdminSupabase();
  if (!db) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const b = parsed.data;
  const { error } = await db.from("newsletter_signups").upsert(
    {
      email: b.email?.toLowerCase() ?? null,
      whatsapp: b.whatsapp?.replace(/[\s-]/g, "") ?? null,
      locale: b.locale,
      region: b.region,
      source: b.source,
    },
    { onConflict: b.email ? "email" : "whatsapp", ignoreDuplicates: true },
  );
  if (error) {
    console.error("[newsletter]", error);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
