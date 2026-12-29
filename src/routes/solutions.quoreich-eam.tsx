import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, Check } from "lucide-react";
import { FinalCta, Section, SectionHeading } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { eamChallenges, eamModules, ui } from "@/content/site";
import { useLang, useT } from "@/lib/i18n";
import { useSiteContent } from "@/lib/site-content";
import { solutionStatusLabel } from "@/lib/solutions";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/solutions/quoreich-eam")({
  head: () => ({
    meta: pageMeta(
      "QUOREICH EAM — gestion des actifs et de la maintenance",
      "QUOREICH EAM is an enterprise asset and maintenance management solution to structure maintenance, manage assets and improve visibility.",
      "/solutions/quoreich-eam",
    ),
    links: pageLinks("/solutions/quoreich-eam"),
  }),
  component: EamPage,
});

function EamPage() {
  const t = useT();
  const lang = useLang();
  const { settings } = useSiteContent();
  const workflow = [
    { fr: "Avis de maintenance", en: "Notification" },
    { fr: "Ordre de travail", en: "Work order" },
    { fr: "Planification", en: "Planning" },
    { fr: "Exécution", en: "Execution" },
    { fr: "Clôture & analyse", en: "Close & analyse" },
  ];

  return (
    <>
      <section className="bg-ink">
        <div className="container-page py-20 md:py-28">
          <div className="flex items-center gap-3">
            <p className="eyebrow text-brand-orange">{t({ fr: "Solution", en: "Solution" })}</p>
            <Badge variant="outline" className="border-ink-border text-ink-foreground">
              {t(ui.status)} : {solutionStatusLabel(settings.eamStatus, lang)}
            </Badge>
          </div>
          <h1 className="mt-5 font-display text-5xl font-semibold text-ink-foreground md:text-7xl">
            QUOREICH EAM
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-muted">
            {t({
              fr: "Une solution de gestion des actifs et de la maintenance pour structurer vos opérations, gérer vos équipements et améliorer la visibilité opérationnelle.",
              en: "An enterprise asset and maintenance management solution to structure maintenance operations, manage assets and improve operational visibility.",
            })}
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild variant="accent" size="lg">
              <Link to="/contact" search={{ type: "demo" }}>
                {t(ui.requestDemo)}
              </Link>
            </Button>
            <Button asChild variant="inverse" size="lg">
              <Link to="/contact" search={{ type: "quote" }}>
                {t(ui.contactSales)}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Enjeux", en: "Challenges" })}
          title={t({
            fr: "Les problèmes que nous voulons résoudre",
            en: "The problems we set out to solve",
          })}
        />
        <ul className="mt-10 grid gap-4 md:grid-cols-2">
          {eamChallenges.map((c) => (
            <li key={c.en} className="flex gap-3 rounded-xl border bg-card p-5">
              <AlertTriangle
                className="mt-0.5 h-5 w-5 shrink-0 text-brand-orange-ink"
                aria-hidden
              />
              <span>{t(c)}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section className="border-y bg-card">
        <SectionHeading
          eyebrow={t({ fr: "Modules", en: "Modules" })}
          title={t({ fr: "Domaines fonctionnels", en: "Functional areas" })}
          text={t({
            fr: "Le périmètre fonctionnel visé par la plateforme. La disponibilité de chaque module est confirmée lors de la démonstration.",
            en: "The functional scope targeted by the platform. Availability of each module is confirmed during the demo.",
          })}
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {eamModules.map((m) => (
            <div key={m.title.en} className="rounded-xl border p-6">
              <Check className="h-5 w-5 text-primary" aria-hidden />
              <h3 className="mt-4 font-semibold">{t(m.title)}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{t(m.text)}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Flux type", en: "Typical workflow" })}
          title={t({ fr: "Du signalement à l'analyse", en: "From report to analysis" })}
        />
        <ol className="mt-10 flex flex-col gap-3 md:flex-row">
          {workflow.map((step, i) => (
            <li key={step.en} className="flex-1 rounded-xl border bg-card p-5">
              <span className="text-xs font-semibold text-brand-orange-ink">0{i + 1}</span>
              <p className="mt-1 font-semibold">{t(step)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 rounded-lg bg-secondary p-5 text-sm text-secondary-foreground">
          {t({
            fr: "Des captures d'écran du produit seront publiées ici dès leur validation.",
            en: "Product screenshots will be published here once approved.",
          })}
        </p>
      </Section>

      <FinalCta />
    </>
  );
}
