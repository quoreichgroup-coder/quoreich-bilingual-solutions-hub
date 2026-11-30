import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import { ArrowRight, Check } from "lucide-react";
import heroImage from "@/assets/hero-maintenance.jpg";
import { CursorFollower } from "@/components/site/cursor-follower";
import { ExpertiseIcon } from "@/components/site/expertise-icon";
import { FinalCta, Section, SectionHeading } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  approach,
  eamModules,
  eamStatus,
  expertise,
  industries,
  principles,
  productStatusLabel,
  ui,
} from "@/content/site";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: pageMeta(
      "Logiciels d'entreprise & services technologiques",
      "QUOREICH GROUP develops enterprise software and technology solutions that help organisations modernise operations and make better decisions.",
      "/",
    ),
    links: pageLinks("/"),
  }),
  component: HomePage,
});

function HomePage() {
  const t = useT();
  const heroRef = useRef<HTMLElement>(null);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-card" ref={heroRef}>
        <CursorFollower containerRef={heroRef} />
        <div
          className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]"
          aria-hidden
        />
        <div className="container-page relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.05fr_1fr]">
          <div>
            <p className="eyebrow">Intelligence Beyond Boundaries</p>
            <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">
              {t({ fr: "Technologie intelligente.", en: "Intelligent technology." })}{" "}
              <span className="text-primary">
                {t({ fr: "Impact réel.", en: "Real business impact." })}
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              {t({
                fr: "QUOREICH GROUP développe des logiciels d'entreprise et des solutions technologiques qui aident les organisations à moderniser leurs opérations, gagner en efficacité et mieux décider.",
                en: "QUOREICH GROUP develops enterprise software and technology solutions that help organisations modernise operations, improve efficiency and make better-informed decisions.",
              })}
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/solutions">
                  {t(ui.explore)} <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/contact">{t(ui.contactUs)}</Link>
              </Button>
            </div>
          </div>
          <div className="relative">
            <div
              className="absolute -left-4 -top-4 h-24 w-24 rounded-xl bg-brand-orange/20"
              aria-hidden
            />
            <img
              src={heroImage}
              alt={t({
                fr: "Technicien de maintenance consultant une tablette près d'équipements industriels",
                en: "Maintenance technician using a tablet next to industrial equipment",
              })}
              width={1600}
              height={1104}
              className="relative aspect-[4/3] w-full rounded-2xl object-cover shadow-card"
            />
          </div>
        </div>
      </section>

      {/* Introduction */}
      <Section className="border-b">
        <div className="grid gap-8 md:grid-cols-[1fr_1.4fr] md:items-end">
          <SectionHeading
            eyebrow={t({ fr: "Qui sommes-nous", en: "Who we are" })}
            title={t({
              fr: "Une société technologique ancrée au Burkina Faso.",
              en: "A technology company rooted in Burkina Faso.",
            })}
          />
          <div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              {t({
                fr: "Nous concevons des logiciels d'entreprise et accompagnons les organisations dans la modernisation de leurs processus, avec une ambition régionale et internationale.",
                en: "We build enterprise software and help organisations modernise their processes, with regional and international ambitions.",
              })}
            </p>
            <Link
              to="/about"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              {t({ fr: "Découvrir QUOREICH GROUP", en: "About QUOREICH GROUP" })}{" "}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </Section>

      {/* Expertise */}
      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Expertise", en: "Expertise" })}
          title={t({ fr: "Nos domaines d'expertise", en: "Our areas of expertise" })}
          text={t({
            fr: "Six domaines complémentaires pour couvrir vos besoins, du conseil au logiciel.",
            en: "Six complementary areas covering your needs, from consulting to software.",
          })}
        />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {expertise.map((item) => (
            <Link
              key={item.key}
              to={item.to}
              className="group rounded-xl border bg-card p-6 shadow-card transition-colors hover:border-primary"
            >
              <ExpertiseIcon name={item.key} />
              <h3 className="mt-5 text-lg font-semibold">{t(item.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(item.text)}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                {t(ui.learnMore)}{" "}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* Featured product */}
      <section className="bg-ink py-20 md:py-28">
        <div className="container-page grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="flex items-center gap-3">
              <p className="eyebrow text-brand-orange">
                {t({ fr: "Produit phare", en: "Featured product" })}
              </p>
              <Badge variant="outline" className="border-ink-border text-ink-foreground">
                {t(productStatusLabel[eamStatus])}
              </Badge>
            </div>
            <h2 className="mt-4 font-display text-4xl font-semibold text-ink-foreground md:text-5xl">
              QUOREICH EAM
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-ink-muted">
              {t({
                fr: "Une plateforme de gestion des actifs et de la maintenance pour structurer vos opérations, suivre vos équipements et gagner en visibilité.",
                en: "An enterprise asset and maintenance management platform to structure operations, track equipment and gain visibility.",
              })}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="accent" size="lg">
                <Link to="/contact" search={{ type: "demo" }}>
                  {t(ui.requestDemo)}
                </Link>
              </Button>
              <Button asChild variant="inverse" size="lg">
                <Link to="/solutions/quoreich-eam">{t(ui.learnMore)}</Link>
              </Button>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {eamModules.map((m) => (
              <li key={m.title.en} className="rounded-xl border border-ink-border p-5">
                <Check className="h-5 w-5 text-brand-orange" aria-hidden />
                <p className="mt-3 font-semibold text-ink-foreground">{t(m.title)}</p>
                <p className="mt-1 text-sm text-ink-muted">{t(m.text)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Industries */}
      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Secteurs", en: "Industries" })}
          title={t({
            fr: "Pensé pour les opérations exigeantes",
            en: "Built for demanding operations",
          })}
          text={t({
            fr: "Les secteurs auxquels nos solutions s'adressent et les enjeux qu'elles visent.",
            en: "The sectors our solutions target and the challenges they address.",
          })}
        />
        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border bg-border sm:grid-cols-2 lg:grid-cols-5">
          {industries.map((ind) => (
            <div key={ind.key} className="bg-card p-6">
              <h3 className="font-semibold">{t(ind.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(ind.text)}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* Approach */}
      <Section className="border-y bg-card">
        <SectionHeading
          eyebrow={t({ fr: "Notre démarche", en: "Our approach" })}
          title={t({
            fr: "Une méthode claire, de l'idée au support",
            en: "A clear method, from idea to support",
          })}
        />
        <ol className="mt-12 grid gap-6 md:grid-cols-5">
          {approach.map((step, i) => (
            <li key={step.title.en} className="relative border-t-2 border-primary pt-5">
              <span className="text-xs font-semibold text-brand-orange-ink">0{i + 1}</span>
              <h3 className="mt-1 text-lg font-semibold">{t(step.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(step.text)}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Why us */}
      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Pourquoi QUOREICH GROUP", en: "Why QUOREICH GROUP" })}
          title={t({
            fr: "Les principes qui guident notre travail",
            en: "The principles behind our work",
          })}
        />
        <div className="mt-12 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map((p) => (
            <div key={p.title.en} className="flex gap-4">
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-brand-orange" aria-hidden />
              <div>
                <h3 className="font-semibold">{t(p.title)}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(p.text)}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <FinalCta />
    </>
  );
}
