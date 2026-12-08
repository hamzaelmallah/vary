"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { BOTTOMS_CM, TOPS_CM, toInches } from "@/lib/size-guide";

export function SizeGuideTable() {
  const t = useTranslations("sizeGuide");
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const v = (n: number) => (unit === "cm" ? n : toInches(n));
  const th = "py-3 pe-4 text-start font-normal text-mute text-xs tracking-[0.2em] uppercase";
  const td = "py-3 pe-4 tabular-nums";
  return (
    <div className="space-y-10">
      <div role="radiogroup" aria-label="Units" className="inline-flex border border-graphite">
        {(["cm", "in"] as const).map((u) => (
          <button key={u} type="button" role="radio" aria-checked={unit === u} onClick={() => setUnit(u)} className={`px-4 py-2 text-xs uppercase ${unit === u ? "bg-silver text-ink" : "text-bone/80"}`}>
            {t(u)}
          </button>
        ))}
      </div>
      <div>
        <h3 className="mb-3 text-sm">{t("tops")}</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-t border-graphite text-sm">
            <thead><tr className="border-b border-graphite"><th className={th} scope="col">{t("size")}</th><th className={th} scope="col">{t("chest")}</th><th className={th} scope="col">{t("length")}</th><th className={th} scope="col">{t("sleeve")}</th></tr></thead>
            <tbody>
              {TOPS_CM.map((r) => (
                <tr key={r.size} className="border-b border-graphite/60"><th scope="row" className={`${td} text-start font-medium`}>{r.size}</th><td className={td}>{v(r.chest)}</td><td className={td}>{v(r.length)}</td><td className={td}>{v(r.sleeve)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-sm">{t("bottoms")}</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] border-t border-graphite text-sm">
            <thead><tr className="border-b border-graphite"><th className={th} scope="col">{t("size")}</th><th className={th} scope="col">{t("waist")}</th><th className={th} scope="col">{t("inseam")}</th><th className={th} scope="col">{t("length")}</th></tr></thead>
            <tbody>
              {BOTTOMS_CM.map((r) => (
                <tr key={r.size} className="border-b border-graphite/60"><th scope="row" className={`${td} text-start font-medium`}>{r.size}</th><td className={td}>{v(r.waist)}</td><td className={td}>{v(r.inseam)}</td><td className={td}>{v(r.length)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-mute">{t("measured")}</p>
      <p className="border-s-2 border-silver ps-4 text-sm text-bone/85">{t("oversized")}</p>
      <div>
        <h3 className="mb-2 text-sm">{t("howTo")}</h3>
        <ul className="space-y-1 text-sm text-mute">
          <li>{t("howToChest")}</li>
          <li>{t("howToWaist")}</li>
          <li>{t("howToInseam")}</li>
        </ul>
      </div>
    </div>
  );
}
