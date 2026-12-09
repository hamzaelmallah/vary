import { useCallback } from "react";
import { useSearchParams } from "react-router";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/format";
import { btn, db, ErrorNote, Loading, useAdminData } from "./shared";

const TABS = [
  { key: "messages", label: "Messages", table: "contact_messages" },
  { key: "signups", label: "Sign-ups", table: "newsletter_signups" },
  { key: "waitlist", label: "Waitlist", table: "waitlist" },
  { key: "reviews", label: "Reviews", table: "reviews" },
] as const;
type Tab = (typeof TABS)[number]["key"];

type Row = Record<string, string | number | boolean | null>;

/** Turn rows into a CSV file the owner can open in Excel / Google Sheets. */
function downloadCsv(name: string, rows: Row[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = `vayro-${name}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function Inbox() {
  const [sp] = useSearchParams();
  const tab: Tab = (TABS.find((t) => t.key === sp.get("tab"))?.key ?? "messages") as Tab;
  const table = TABS.find((t) => t.key === tab)!.table;
  const load = useCallback(async (c: SupabaseClient) => {
    const { data, error } = await c.from(table).select("*").order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error(error.message);
    const rows = (data as Row[]) ?? [];
    if (table !== "reviews" || !rows.length) return rows;
    // Show the product slug next to each review (one small extra query instead of a join).
    const ids = [...new Set(rows.map((r) => String(r.product_id)))];
    const { data: products } = await c.from("products").select("id, slug").in("id", ids);
    const slug = new Map((products ?? []).map((p: { id: string; slug: string }) => [p.id, p.slug]));
    return rows.map((r): Row => ({ ...r, product: slug.get(String(r.product_id)) ?? String(r.product_id).slice(0, 8) }));
  }, [table]);
  const { data: rows, error, reload } = useAdminData(load);

  async function markHandled(id: string, handled: boolean) {
    await (await db()).from("contact_messages").update({ handled }).eq("id", id);
    void reload();
  }

  async function moderate(id: string, status: "approved" | "rejected" | "pending") {
    await (await db()).from("reviews").update({ status }).eq("id", id);
    void reload();
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-xl">Inbox</h1>
        <nav className="flex gap-4 text-xs tracking-[0.2em] uppercase" aria-label="Inbox sections">
          {TABS.map((t) => (
            <Link key={t.key} href={`/admin/inbox?tab=${t.key}`} aria-current={tab === t.key ? "page" : undefined} className={tab === t.key ? "text-silver underline underline-offset-4" : "text-mute hover:text-bone"}>
              {t.label}
            </Link>
          ))}
        </nav>
        <button onClick={() => rows && downloadCsv(tab, rows)} disabled={!rows?.length} className={btn}>Download CSV</button>
      </div>
      {error && <ErrorNote error={error} retry={reload} />}
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <p className="text-sm text-mute">Nothing here yet.</p>}

      {tab === "messages" && (
        <ul className="space-y-4">
          {rows?.map((m) => (
            <li key={String(m.id)} className={`border p-5 text-sm ${m.handled ? "border-graphite/50 opacity-60" : "border-graphite"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p>
                  <b>{m.name}</b> · <a href={`mailto:${m.email}?subject=Re: your message to VAYRO`} className="underline">{m.email}</a>
                  {m.order_number ? <> · order {m.order_number}</> : null}
                </p>
                <span className="text-xs text-mute">{formatDate(String(m.created_at), "en", true)}</span>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-bone/85">{m.message}</p>
              <button onClick={() => markHandled(String(m.id), !m.handled)} className="mt-4 text-xs text-mute underline underline-offset-4 hover:text-bone">
                {m.handled ? "Mark as not done" : "Mark as done"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {tab === "reviews" && (
        <ul className="space-y-4">
          {rows?.map((r) => (
            <li key={String(r.id)} className={`border p-5 text-sm ${r.status === "pending" ? "border-silver" : "border-graphite/60"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <p>
                  <b>{r.author_name}</b> · {"★".repeat(Number(r.rating))}{"☆".repeat(5 - Number(r.rating))} · {r.product}
                  {r.verified ? <span className="text-ok"> · verified buyer</span> : null}
                </p>
                <span className="text-xs text-mute">{formatDate(String(r.created_at), "en", true)} · <b className="uppercase">{r.status}</b></span>
              </div>
              <p className="mt-2 text-xs text-mute">Fit: {r.fit}{r.size ? ` · size ${r.size}` : ""}</p>
              {r.title && <p className="mt-3 font-medium">{r.title}</p>}
              <p className="mt-2 whitespace-pre-wrap text-bone/85">{r.body}</p>
              <div className="mt-4 flex gap-5 text-xs">
                {r.status !== "approved" && <button onClick={() => moderate(String(r.id), "approved")} className="text-ok underline underline-offset-4">Approve (show on site)</button>}
                {r.status !== "rejected" && <button onClick={() => moderate(String(r.id), "rejected")} className="text-danger underline underline-offset-4">Reject (hide)</button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      {(tab === "signups" || tab === "waitlist") && rows && rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-graphite text-xs text-mute">
                {(tab === "signups" ? ["Email", "WhatsApp", "Lang", "Region", "Source", "Date"] : ["Email", "Type", "Product / drop", "Size", "Notified", "Date"]).map((h) => (
                  <th key={h} scope="col" className="py-3 text-start font-normal">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={String(r.id)} className="border-b border-graphite/60">
                  {tab === "signups" ? (
                    <>
                      <td className="py-3">{r.email ?? "—"}</td>
                      <td className="py-3" dir="ltr">{r.whatsapp ?? "—"}</td>
                      <td className="py-3">{r.locale}</td>
                      <td className="py-3">{r.region}</td>
                      <td className="py-3 text-mute">{r.source}</td>
                    </>
                  ) : (
                    <>
                      <td className="py-3">{r.email}</td>
                      <td className="py-3">{r.kind}</td>
                      <td className="py-3 text-mute">{r.drop_slug ?? String(r.product_id ?? "").slice(0, 8)}</td>
                      <td className="py-3">{r.size ?? "—"}</td>
                      <td className="py-3">{r.notified_at ? "yes" : "no"}</td>
                    </>
                  )}
                  <td className="py-3 text-mute">{formatDate(String(r.created_at), "en")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
