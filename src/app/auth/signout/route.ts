import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";

export async function POST(req: Request) {
  const db = await getServerSupabase();
  await db?.auth.signOut();
  const locale = new URL(req.url).searchParams.get("locale") === "ar" ? "ar" : "en";
  return NextResponse.redirect(new URL(`/${locale}`, req.url), { status: 303 });
}
