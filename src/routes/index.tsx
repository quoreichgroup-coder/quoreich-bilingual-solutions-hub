import { createFileRoute, Link } from "@tanstack/react-router";
import { useRef } from "react";
import {
  ArrowRight,
  Check,
  Clock,
  GraduationCap,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import heroImage from "@/assets/hero-maintenance.jpg";
import { ClientsSection } from "@/components/site/clients-section";
import { CursorFollower } from "@/components/site/cursor-follower";
import { ExpertiseIcon } from "@/components/site/expertise-icon";
import { FinalCta, Section, SectionHeading } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { approach, eamModules, expertise, industries, principles, ui } from "@/content/site";
import { useLang, useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import { useSiteContent } from "@/lib/site-content";
import { solutionStatusLabel } from "@/lib/solutions";
import {
  fetchPublishedTrainings,
  trainingFormatLabel,
  trainingLevelLabel,
  type Training,
} from "@/lib/trainings";

export const Route = createFileRoute("/")({
  loader: async () => {
    try {
      const trainings = await fetchPublishedTrainings();
      return { featuredTrainings: trainings.slice(0, 3) };
    } catch {
      return { featuredTrainings: [] as Training[] };
    }
  },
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
  const { featuredTrainings } = Route.useLoaderData();
  const lang = useLang();
  const t = useT();
  const { settings } = useSiteContent();
  const heroRef = useRef<HTMLElement>(null);

  return (
    <>
      {/* Hero */}
      <section className="hero-glow relative overflow-hidden border-b bg-card" ref={heroRef}>
        <CursorFollower containerRef={heroRef} />
        <div
          className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_72%)]"
          aria-hidden
        />
        <div className="container-page relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.08fr_1fr]">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5 text-brand-orange-ink" aria-hidden />
              <span>
                {t({
                  fr: "Ingénierie logicielle · Burkina Faso & Afrique de l'Ouest",
                  en: "Enterprise engineering · Burkina Faso & West Africa",
                })}
              </span>
            </div>
            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.06] tracking-tight md:text-6xl">
              {t({ fr: "Technologie intelligente.", en: "Intelligent technology." })}{" "}
              <span className="bg-gradient-to-r from-primary to-primary-hover bg-clip-text text-transparent">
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
              <Button asChild size="lg" className="shadow-sm">
                <Link to="/solutions">
                  {t(ui.explore)} <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/training">
                  <GraduationCap data-icon="inline-start" />
                  {t({ fr: "Nos formations", en: "Our trainings" })}
                </Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link to="/contact">{t(ui.contactUs)}</Link>
              </Button>
            </div>
          </div>

          <div className="animate-fade-up relative lg:pl-4">
            <div
              className="absolute -left-2 -top-4 h-28 w-28 rounded-2xl bg-brand-orange/20 blur-[1px]"
              aria-hidden
            />
            <div
              className="absolute -bottom-4 -right-3 h-28 w-28 rounded-2xl bg-primary/15 blur-[1px]"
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
              className="relative aspect-[4/3] w-full rounded-2xl border object-cover shadow-card"
            />
            <div className="relative -mt-10 ml-4 mr-4 rounded-xl border bg-card/95 p-4 shadow-lg backdrop-blur sm:ml-6 sm:mr-auto sm:max-w-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <ShieldCheck className="size-4 text-brand-orange-ink" aria-hidden />
                  QUOREICH EAM
                </span>
                <Badge variant="secondary" className="text-[11px]">
                  {solutionStatusLabel(settings.eamStatus, lang)}
                </Badge>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {t({
                  fr: "Registre d'équipements, plans préventifs et ordres de travail réunis sur une seule plateforme.",
                  en: "Asset registry, preventive schedules and work orders unified on one platform.",
                })}
              </p>
            </div>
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
              className="group relative overflow-hidden rounded-2xl border bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
            >
              <span
                className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-brand-orange to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                aria-hidden
              />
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
                {solutionStatusLabel(settings.eamStatus, lang)}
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
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border bg-border shadow-card sm:grid-cols-2 lg:grid-cols-5">
          {industries.map((ind) => (
            <div key={ind.key} className="bg-card p-6 transition-colors hover:bg-muted/40">
              <h3 className="font-semibold">{t(ind.title)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(ind.text)}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* QUOREICH Academy / Trainings */}
      <Section className="border-t bg-muted/30">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow={t({ fr: "QUOREICH Academy · Formations", en: "QUOREICH Academy · Training" })}
            title={t({
              fr: "Montez en compétences avec nos formations pratiques",
              en: "Upskill your teams with hands-on training",
            })}
            text={t({
              fr: "Des parcours animés par nos ingénieurs en maintenance industrielle, ERP, données et développement logiciel.",
              en: "Practitioner-led programs in industrial maintenance, ERP, data analytics and software engineering.",
            })}
          />
          <Button asChild variant="outline">
            <Link to="/training">
              {t({ fr: "Toutes les formations", en: "All trainings" })} <ArrowRight />
            </Link>
          </Button>
        </div>

        {featuredTrainings.length > 0 ? (
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {featuredTrainings.map((training) => (
              <Link
                key={training.id}
                to="/training/$slug"
                params={{ slug: training.slug }}
                className="group flex flex-col rounded-2xl border bg-card p-6 shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{training.category}</Badge>
                  <Badge variant="outline">{trainingLevelLabel(training.level, lang)}</Badge>
                </div>
                <h3 className="mt-4 text-lg font-semibold leading-snug group-hover:text-primary">
                  {lang === "fr" ? training.titleFr : training.titleEn}
                </h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                  {lang === "fr" ? training.summaryFr : training.summaryEn}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="size-3.5 text-primary" aria-hidden />
                    {lang === "fr" ? training.durationFr : training.durationEn}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-primary" aria-hidden />
                    {trainingFormatLabel(training.format, lang)}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl border bg-card p-8 shadow-card md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <GraduationCap className="size-6" aria-hidden />
              </span>
              <div>
                <h3 className="text-lg font-semibold">
                  {t({
                    fr: "Formations inter-entreprises et intra-entreprise",
                    en: "Public sessions & custom corporate training",
                  })}
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                  {t({
                    fr: "Consultez notre catalogue de formations ou demandez un programme sur mesure adapté à vos outils et à vos équipes.",
                    en: "Browse our training catalog or request a custom curriculum tailored to your tools and teams.",
                  })}
                </p>
              </div>
            </div>
            <Button asChild>
              <Link to="/training">
                {t({ fr: "Découvrir l'offre", en: "Explore training" })} <ArrowRight />
              </Link>
            </Button>
          </div>
        )}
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

      <ClientsSection />
      <FinalCta />
    </>
  );
}
