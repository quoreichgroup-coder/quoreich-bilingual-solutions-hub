import { createFileRoute } from "@tanstack/react-router";
import { FinalCta, PageHero, Section } from "@/components/site/sections";
import { industries } from "@/content/site";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/industries")({
  head: () => ({
    meta: pageMeta(
      "Secteurs d'activité",
      "Mining, manufacturing, energy, logistics and professional services: the operational challenges QUOREICH GROUP solutions address.",
      "/industries",
    ),
    links: pageLinks("/industries"),
  }),
  component: IndustriesPage,
});

function IndustriesPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Secteurs", en: "Industries" })}
        title={t({ fr: "Des enjeux opérationnels concrets", en: "Real operational challenges" })}
        text={t({
          fr: "Les secteurs que nous ciblons et les problématiques que la technologie peut aider à résoudre.",
          en: "The sectors we target and the challenges technology can help solve.",
        })}
      />
      <Section>
        <div className="divide-y rounded-xl border bg-card">
          {industries.map((ind, i) => (
            <div
              key={ind.key}
              className="grid gap-3 p-7 md:grid-cols-[80px_1fr_2fr] md:items-baseline"
            >
              <span className="text-sm font-semibold text-brand-orange-ink">0{i + 1}</span>
              <h2 className="text-xl font-semibold">{t(ind.title)}</h2>
              <p className="text-muted-foreground">{t(ind.text)}</p>
            </div>
          ))}
        </div>
      </Section>
      <FinalCta />
    </>
  );
}
