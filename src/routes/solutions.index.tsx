import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ExpertiseIcon } from "@/components/site/expertise-icon";
import { FinalCta, PageHero, Section } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { eamStatus, expertise, productStatusLabel, ui } from "@/content/site";
import { useT } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/solutions/")({
  head: () => ({
    meta: pageMeta(
      "Solutions",
      "Enterprise software, asset management, data analytics and automation solutions by QUOREICH GROUP.",
    ),
  }),
  component: SolutionsPage,
});

function SolutionsPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Solutions", en: "Solutions" })}
        title={t({ fr: "Des solutions pour moderniser vos opérations", en: "Solutions to modernise your operations" })}
        text={t({
          fr: "Nos produits logiciels et nos capacités technologiques, présentés avec transparence sur leur statut.",
          en: "Our software products and technology capabilities, with transparency about their status.",
        })}
      />
      <Section>
        <div className="rounded-2xl border bg-card p-8 shadow-card md:p-12">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">{t({ fr: "Produit", en: "Product" })}</p>
            <Badge variant="secondary">{t(productStatusLabel[eamStatus])}</Badge>
          </div>
          <h2 className="mt-3 font-display text-3xl font-semibold md:text-4xl">QUOREICH EAM</h2>
          <p className="mt-4 max-w-2xl text-muted-foreground">
            {t({
              fr: "Gestion des actifs industriels et de la maintenance : équipements, ordres de travail, maintenance préventive et analytique.",
              en: "Industrial asset and maintenance management: equipment, work orders, preventive maintenance and analytics.",
            })}
          </p>
          <Button asChild className="mt-6">
            <Link to="/solutions/quoreich-eam">
              {t(ui.learnMore)} <ArrowRight />
            </Link>
          </Button>
        </div>

        <h2 className="mt-20 text-2xl font-bold">{t({ fr: "Capacités", en: "Capabilities" })}</h2>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {expertise
            .filter((e) => e.key !== "eam")
            .map((item) => (
              <div key={item.key} className="rounded-xl border bg-card p-6">
                <ExpertiseIcon name={item.key} />
                <h3 className="mt-5 text-lg font-semibold">{t(item.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(item.text)}</p>
              </div>
            ))}
        </div>
      </Section>
      <FinalCta />
    </>
  );
}
