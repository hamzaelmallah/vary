import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Reveal } from "@/components/motion/Reveal";
import { getCommunityTiles } from "@/lib/community";
import { site } from "@/lib/site";

export async function Community() {
  const t = await getTranslations("home");
  const { tiles, live } = await getCommunityTiles();
  return (
    <section aria-labelledby="community" className="mx-auto max-w-[1600px] px-4 py-28 sm:px-8">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label">{t("community")}</p>
          <h2 id="community" className="display mt-3 text-2xl sm:text-4xl">{t("communityTitle")}</h2>
        </div>
        <div className="flex gap-6 text-xs tracking-[0.3em] uppercase">
          <a href={site.instagram} target="_blank" rel="noopener" className="border-b border-silver pb-1 hover:text-silver">{t("communityCta")}</a>
          <a href={site.tiktok} target="_blank" rel="noopener" className="border-b border-graphite pb-1 text-mute hover:text-bone">{t("communityTiktok")}</a>
        </div>
      </div>
      <ul className="mt-12 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {tiles.map((tile, i) => (
          <Reveal as="li" key={`${tile.image}-${i}`} delay={(i % 4) * 80} className={i === 0 ? "col-span-2 row-span-2" : ""}>
            <a href={tile.href} target="_blank" rel="noopener" className="group relative block aspect-square overflow-hidden bg-charcoal" data-cursor="product">
              <Image
                src={tile.image}
                alt={tile.alt}
                fill
                unoptimized={live}
                sizes={i === 0 ? "(min-width: 640px) 50vw, 100vw" : "(min-width: 640px) 25vw, 50vw"}
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-end bg-gradient-to-t from-ink/80 to-transparent p-4 text-xs tracking-[0.2em] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                {tile.handle} · #{site.hashtag}
              </span>
            </a>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
