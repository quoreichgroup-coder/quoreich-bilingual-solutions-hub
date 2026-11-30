import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  Users,
} from "lucide-react";
import { FinalCta, Section, SectionHeading } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useLang, useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import { fetchPublishedTraining, trainingFormatLabel, trainingLevelLabel } from "@/lib/trainings";

export const Route = createFileRoute("/training/$slug")({
  loader: async ({ params }) => {
    try {
      return await fetchPublishedTraining(params.slug);
    } catch (error) {
      if (error instanceof Error && error.name === "NotFoundError") {
        throw notFound();
      }
      throw error;
    }
  },
  head: ({ loaderData, params }) => ({
    meta: pageMeta(
      loaderData?.titleFr || "Formation",
      loaderData?.summaryFr || "",
      `/training/${params.slug}`,
    ),
    links: pageLinks(`/training/${params.slug}`),
  }),
  component: TrainingDetailPage,
});

function TrainingDetailPage() {
  const training = Route.useLoaderData();
  const lang = useLang();
  const t = useT();

  const title = lang === "fr" ? training.titleFr : training.titleEn;
  const summary = lang === "fr" ? training.summaryFr : training.summaryEn;
  const audience = lang === "fr" ? training.audienceFr : training.audienceEn;
  const duration = lang === "fr" ? training.durationFr : training.durationEn;
  const objectives = lang === "fr" ? training.objectivesFr : training.objectivesEn;
  const syllabus = lang === "fr" ? training.syllabusFr : training.syllabusEn;

  return (
    <>
      <section className="bg-ink text-ink-foreground">
        <div className="container-page py-16 md:py-24">
          <Link
            to="/training"
            className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted hover:text-ink-foreground"
          >
            <ArrowLeft className="size-3.5" />
            {t({ fr: "Toutes les formations", en: "All trainings" })}
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <Badge variant="secondary">{training.category}</Badge>
            <Badge variant="outline" className="border-ink-border text-ink-foreground">
              {trainingLevelLabel(training.level, lang)}
            </Badge>
            <Badge variant="outline" className="border-ink-border text-ink-foreground">
              {trainingFormatLabel(training.format, lang)}
            </Badge>
          </div>

          <h1 className="mt-5 max-w-4xl font-display text-3xl font-semibold tracking-tight md:text-5xl">
            {title}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-muted">{summary}</p>

          <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-ink-muted">
            <span className="inline-flex items-center gap-2">
              <Clock className="size-4 text-brand-orange" aria-hidden />
              {duration}
            </span>
            <span className="inline-flex items-center gap-2">
              <MapPin className="size-4 text-brand-orange" aria-hidden />
              {trainingFormatLabel(training.format, lang)}
            </span>
            {training.nextSession && (
              <span className="inline-flex items-center gap-2">
                <Calendar className="size-4 text-brand-orange" aria-hidden />
                {training.nextSession}
              </span>
            )}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="accent" size="lg">
              <Link to="/contact" search={{ type: "quote" }}>
                {t({ fr: "S'inscrire ou demander un devis", en: "Register or request a quote" })}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {training.imageUrl && (
        <div className="container-page -mt-4">
          <img
            src={training.imageUrl}
            alt={title}
            className="max-h-[28rem] w-full rounded-2xl border object-cover shadow-card"
          />
        </div>
      )}

      <Section>
        <div className="grid gap-10 lg:grid-cols-3">
          <div className="space-y-12 lg:col-span-2">
            <div>
              <SectionHeading
                eyebrow={t({ fr: "Objectifs pédagogiques", en: "Learning objectives" })}
                title={t({
                  fr: "Ce que vous saurez maîtriser",
                  en: "What you will master",
                })}
              />
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {objectives.map((item, index) => (
                  <li
                    key={`${item}-${index}`}
                    className="flex items-start gap-3 rounded-xl border bg-card p-4 text-sm leading-relaxed"
                  >
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <SectionHeading
                eyebrow={t({ fr: "Programme", en: "Syllabus" })}
                title={t({
                  fr: "Contenu de la formation",
                  en: "Course modules",
                })}
              />
              <ol className="mt-6 grid gap-3">
                {syllabus.map((moduleTitle, index) => (
                  <li
                    key={`${moduleTitle}-${index}`}
                    className="flex items-start gap-4 rounded-xl border bg-card p-4"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="pt-1 text-sm font-medium leading-relaxed">{moduleTitle}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border bg-card p-6 shadow-card">
              <div className="flex items-center gap-2 text-primary">
                <GraduationCap className="size-5" aria-hidden />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  {t({ fr: "Fiche pratique", en: "Quick facts" })}
                </span>
              </div>

              <dl className="mt-5 grid gap-4 text-sm">
                <div className="flex items-start gap-3 border-b pb-3">
                  <Users className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t({ fr: "Public cible", en: "Target audience" })}
                    </dt>
                    <dd className="mt-0.5 font-medium">{audience}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3 border-b pb-3">
                  <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t({ fr: "Durée", en: "Duration" })}
                    </dt>
                    <dd className="mt-0.5 font-medium">{duration}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3 border-b pb-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t({ fr: "Format & Niveau", en: "Format & Level" })}
                    </dt>
                    <dd className="mt-0.5 font-medium">
                      {trainingFormatLabel(training.format, lang)} ·{" "}
                      {trainingLevelLabel(training.level, lang)}
                    </dd>
                  </div>
                </div>
                {training.nextSession && (
                  <div className="flex items-start gap-3 border-b pb-3">
                    <Calendar
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        {t({ fr: "Prochaine session", en: "Next session" })}
                      </dt>
                      <dd className="mt-0.5 font-medium">{training.nextSession}</dd>
                    </div>
                  </div>
                )}
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t({ fr: "Tarif", en: "Pricing" })}
                  </dt>
                  <dd className="mt-1 text-lg font-semibold text-foreground">
                    {training.priceLabel || t({ fr: "Sur devis", en: "On quote" })}
                  </dd>
                </div>
              </dl>

              <Button asChild className="mt-6 w-full" size="lg">
                <Link to="/contact" search={{ type: "quote" }}>
                  {t({ fr: "Demander une inscription", en: "Request enrollment" })}
                </Link>
              </Button>
            </div>
          </aside>
        </div>
      </Section>

      <FinalCta />
    </>
  );
}
