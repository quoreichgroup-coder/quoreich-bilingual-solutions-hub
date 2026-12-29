import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { ExpertiseIcon } from "@/components/site/expertise-icon";
import { FinalCta, PageHero, Section } from "@/components/site/sections";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { expertise, ui } from "@/content/site";
import { useLang, useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import { useSiteContent } from "@/lib/site-content";
import { fetchPublishedSolutions, solutionStatusLabel } from "@/lib/solutions";

export const Route = createFileRoute("/solutions/")({
  loader: async () => {
    try {
      return { solutions: await fetchPublishedSolutions(), error: false };
    } catch {
      return {
        solutions: [],
        error: true,
      };
    }
  },
  head: () => ({
    meta: pageMeta(
      "Solutions",
      "Enterprise software, asset management, data analytics and automation solutions by QUOREICH GROUP.",
      "/solutions",
    ),
    links: pageLinks("/solutions"),
  }),
  component: SolutionsPage,
});

function SolutionsPage() {
  const t = useT();
  const lang = useLang();
  const { settings } = useSiteContent();
  const { solutions, error } = Route.useLoaderData();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Solutions", en: "Solutions" })}
        title={t({
          fr: "Des solutions pour moderniser vos opérations",
          en: "Solutions to modernise your operations",
        })}
        text={t({
          fr: "Nos produits logiciels et nos capacités technologiques, présentés avec transparence sur leur statut.",
          en: "Our software products and technology capabilities, with transparency about their status.",
        })}
      />
      <Section>
        <div className="rounded-2xl border bg-card p-8 shadow-card md:p-12">
          <div className="flex flex-wrap items-center gap-3">
            <p className="eyebrow">{t({ fr: "Produit", en: "Product" })}</p>
            <Badge variant="secondary">{solutionStatusLabel(settings.eamStatus, lang)}</Badge>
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

        {error && (
          <Alert variant="destructive" className="mt-8">
            <AlertTitle>
              {t({ fr: "Solutions non chargées", en: "Solutions could not be loaded" })}
            </AlertTitle>
            <AlertDescription>
              {t({
                fr: "Impossible de charger les solutions pour le moment. Veuillez réessayer.",
                en: "Solutions could not be loaded right now. Please try again.",
              })}
            </AlertDescription>
          </Alert>
        )}
        {solutions.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold">
              {t({
                fr: "Solutions développées par QUOREICH",
                en: "Solutions developed by QUOREICH",
              })}
            </h2>
            <div className="mt-7 grid gap-5 md:grid-cols-2">
              {solutions.map((solution) => (
                <article key={solution.id} className="overflow-hidden rounded-xl border bg-card">
                  {solution.imageUrl && (
                    <img
                      src={solution.imageUrl}
                      alt={lang === "fr" ? solution.nameFr : solution.nameEn}
                      className="aspect-[16/8] w-full object-cover"
                    />
                  )}
                  <div className="p-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="eyebrow">{t({ fr: "Solution", en: "Solution" })}</p>
                      <Badge variant="secondary">
                        {solutionStatusLabel(solution.status, lang)}
                      </Badge>
                      {solution.featured && <Badge>{t({ fr: "À la une", en: "Featured" })}</Badge>}
                    </div>
                    <h3 className="mt-3 text-xl font-semibold">
                      {lang === "fr" ? solution.nameFr : solution.nameEn}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {lang === "fr" ? solution.summaryFr : solution.summaryEn}
                    </p>
                    <Button asChild variant="outline" className="mt-5">
                      <Link to="/solutions/$slug" params={{ slug: solution.slug }}>
                        {t(ui.learnMore)} <ArrowRight />
                      </Link>
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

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
