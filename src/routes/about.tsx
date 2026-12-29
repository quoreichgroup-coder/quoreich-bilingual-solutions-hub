import { createFileRoute } from "@tanstack/react-router";
import { FinalCta, PageHero, Section, SectionHeading } from "@/components/site/sections";
import { TeamSection } from "@/components/site/team-section";
import { values } from "@/content/site";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: pageMeta(
      "À propos",
      "QUOREICH GROUP SARL is a Burkina Faso-based technology company developing enterprise software and technology services.",
      "/about",
    ),
    links: pageLinks("/about"),
  }),
  component: AboutPage,
});

function AboutPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "À propos", en: "About us" })}
        title={t({ fr: "L'intelligence sans frontières", en: "Intelligence Beyond Boundaries" })}
        text={t({
          fr: "QUOREICH GROUP SARL est une société technologique basée au Burkina Faso qui développe des logiciels d'entreprise et des services technologiques.",
          en: "QUOREICH GROUP SARL is a Burkina Faso-based technology company developing enterprise software and technology services.",
        })}
      />
      <Section>
        <div className="grid gap-10 md:grid-cols-2">
          <div className="rounded-xl border bg-card p-8">
            <p className="eyebrow">{t({ fr: "Mission", en: "Mission" })}</p>
            <p className="mt-4 text-lg leading-relaxed">
              {t({
                fr: "Développer des solutions technologiques utiles qui améliorent l'efficacité opérationnelle et la prise de décision des organisations.",
                en: "Develop useful technology solutions that improve organisations' operational efficiency and decision-making.",
              })}
            </p>
          </div>
          <div className="rounded-xl border bg-card p-8">
            <p className="eyebrow">{t({ fr: "Vision", en: "Vision" })}</p>
            <p className="mt-4 text-lg leading-relaxed">
              {t({
                fr: "Contribuer à l'innovation numérique et à la modernisation des entreprises, au Burkina Faso, en Afrique de l'Ouest et au-delà.",
                en: "Contribute to digital innovation and enterprise modernisation in Burkina Faso, West Africa and beyond.",
              })}
            </p>
          </div>
        </div>
      </Section>
      <Section className="border-y bg-card">
        <SectionHeading
          eyebrow={t({ fr: "Valeurs", en: "Values" })}
          title={t({ fr: "Nos valeurs", en: "Our values" })}
        />
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {values.map((v) => (
            <div key={v.title.en} className="border-t-2 border-brand-orange pt-4">
              <h3 className="font-semibold">{t(v.title)}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{t(v.text)}</p>
            </div>
          ))}
        </div>
      </Section>
      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Présence", en: "Where we are" })}
          title={t({
            fr: "Basés au Burkina Faso, tournés vers le monde",
            en: "Based in Burkina Faso, looking outward",
          })}
          text={t({
            fr: "Notre siège est au Burkina Faso. Nous accompagnons des projets en Afrique de l'Ouest et à l'international.",
            en: "Our headquarters are in Burkina Faso. We support projects across West Africa and internationally.",
          })}
        />
      </Section>
      <TeamSection />
      <FinalCta />
    </>
  );
}
