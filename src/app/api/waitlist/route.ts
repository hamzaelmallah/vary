import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminSupabase, getViewer } from "@/lib/supabase/server";

const Body = z.object({
  kind: z.enum(["drop", "restock"]),
  email: z.email().max(200),
  productId: z.string().uuid().optional(),
  dropSlug: z.string().max(80).optional(),
  size: z.string().max(4).optional(),
  locale: z.enum(["en", "ar"]).default("en"),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (!parsed.data.productId && !parsed.data.dropSlug)) return NextResponse.json({ error: "validation" }, { status: 400 });
  const db = getAdminSupabase();
  if (!db) return NextResponse.json({ error: "not_configured" }, { status: 503 });
  const b = parsed.data;
  const viewer = await getViewer();
  const { error } = await db.from("waitlist").insert({
    kind: b.kind,
    email: b.email.toLowerCase(),
    product_id: b.productId ?? null,
    drop_slug: b.dropSlug ?? null,
    size: b.size ?? null,
    locale: b.locale,
    user_id: viewer.user?.id ?? null,
  });
  if (error && error.code !== "23505") {
    console.error("[waitlist]", error);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
