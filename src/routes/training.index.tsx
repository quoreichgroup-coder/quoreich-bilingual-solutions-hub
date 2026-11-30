import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, Calendar, Clock, GraduationCap, MapPin, Search, Sparkles } from "lucide-react";
import { FinalCta, PageHero, Section } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLang, useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import {
  fetchPublishedTrainings,
  trainingFormatLabel,
  trainingLevelLabel,
  type Training,
  type TrainingFormat,
  type TrainingLevel,
} from "@/lib/trainings";

export const Route = createFileRoute("/training/")({
  loader: async () => {
    try {
      return { trainings: await fetchPublishedTrainings(), unavailable: false };
    } catch {
      return { trainings: [] as Training[], unavailable: true };
    }
  },
  head: () => ({
    meta: pageMeta(
      "Formations & Training",
      "Découvrez les programmes de formation professionnelle QUOREICH GROUP en gestion des actifs, ERP, données et ingénierie logicielle.",
      "/training",
    ),
    links: pageLinks("/training"),
  }),
  component: TrainingIndexPage,
});

function TrainingIndexPage() {
  const { trainings, unavailable } = Route.useLoaderData();
  const lang = useLang();
  const t = useT();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedFormat, setSelectedFormat] = useState<"ALL" | TrainingFormat>("ALL");
  const [selectedLevel, setSelectedLevel] = useState<"ALL" | TrainingLevel>("ALL");

  const categories = useMemo(
    () => Array.from(new Set(trainings.map((item) => item.category))).sort(),
    [trainings],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return trainings.filter((item) => {
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) return false;
      if (selectedFormat !== "ALL" && item.format !== selectedFormat) return false;
      if (selectedLevel !== "ALL" && item.level !== selectedLevel) return false;
      if (!query) return true;
      const haystack = [
        item.titleFr,
        item.titleEn,
        item.summaryFr,
        item.summaryEn,
        item.category,
        item.audienceFr,
        item.audienceEn,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [trainings, search, selectedCategory, selectedFormat, selectedLevel]);

  return (
    <>
      <PageHero
        eyebrow={t({ fr: "QUOREICH Academy · Formations", en: "QUOREICH Academy · Training" })}
        title={t({
          fr: "Développez les compétences numériques et industrielles de vos équipes",
          en: "Build your teams' digital and industrial capabilities",
        })}
        text={t({
          fr: "Des parcours pratiques orientés terrain en gestion de maintenance (EAM), ERP, analyse de données et développement logiciel, animés par nos ingénieurs.",
          en: "Hands-on, field-oriented programs in asset & maintenance management (EAM), ERP, data analytics and software engineering led by our practitioners.",
        })}
      />

      <Section>
        <div className="mb-10 flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-card md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t({
                fr: "Rechercher une formation, un thème…",
                en: "Search a training program, topic…",
              })}
              aria-label={t({ fr: "Rechercher une formation", en: "Search trainings" })}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              aria-label={t({ fr: "Catégorie", en: "Category" })}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="ALL">
                {t({ fr: "Toutes les catégories", en: "All categories" })}
              </option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            <select
              value={selectedFormat}
              onChange={(event) => setSelectedFormat(event.target.value as "ALL" | TrainingFormat)}
              aria-label={t({ fr: "Format", en: "Format" })}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="ALL">{t({ fr: "Tous les formats", en: "All formats" })}</option>
              <option value="IN_PERSON">{trainingFormatLabel("IN_PERSON", lang)}</option>
              <option value="ONLINE">{trainingFormatLabel("ONLINE", lang)}</option>
              <option value="HYBRID">{trainingFormatLabel("HYBRID", lang)}</option>
            </select>
            <select
              value={selectedLevel}
              onChange={(event) => setSelectedLevel(event.target.value as "ALL" | TrainingLevel)}
              aria-label={t({ fr: "Niveau", en: "Level" })}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="ALL">{t({ fr: "Tous les niveaux", en: "All levels" })}</option>
              <option value="BEGINNER">{trainingLevelLabel("BEGINNER", lang)}</option>
              <option value="INTERMEDIATE">{trainingLevelLabel("INTERMEDIATE", lang)}</option>
              <option value="ADVANCED">{trainingLevelLabel("ADVANCED", lang)}</option>
            </select>
          </div>
        </div>

        {unavailable && (
          <div className="mb-8 rounded-xl border border-dashed bg-muted/40 p-6 text-center text-sm text-muted-foreground">
            {t({
              fr: "Le catalogue des formations est momentanément indisponible. Contactez-nous pour recevoir le programme complet.",
              en: "The training catalog is temporarily unavailable. Contact us to receive the full program.",
            })}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card p-12 text-center">
            <GraduationCap className="mx-auto size-10 text-primary/70" aria-hidden />
            <h2 className="mt-4 text-xl font-semibold">
              {trainings.length === 0
                ? t({
                    fr: "Nos prochaines formations arrivent bientôt",
                    en: "Our upcoming training programs are coming soon",
                  })
                : t({
                    fr: "Aucune formation ne correspond à votre recherche",
                    en: "No training matches your filters",
                  })}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground">
              {trainings.length === 0
                ? t({
                    fr: "Nous concevons aussi des formations intra-entreprise sur mesure adaptées à vos outils et processus.",
                    en: "We also design custom in-house training tailored to your tools and operational workflows.",
                  })
                : t({
                    fr: "Essayez d'élargir vos filtres ou contactez notre équipe pour un programme dédié.",
                    en: "Try clearing some filters or contact our team for a tailored program.",
                  })}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {trainings.length > 0 && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setSelectedCategory("ALL");
                    setSelectedFormat("ALL");
                    setSelectedLevel("ALL");
                  }}
                >
                  {t({ fr: "Réinitialiser les filtres", en: "Reset filters" })}
                </Button>
              )}
              <Button asChild>
                <Link to="/contact" search={{ type: "quote" }}>
                  {t({ fr: "Demander une formation sur mesure", en: "Request custom training" })}
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((training) => {
              const title = lang === "fr" ? training.titleFr : training.titleEn;
              const summary = lang === "fr" ? training.summaryFr : training.summaryEn;
              const duration = lang === "fr" ? training.durationFr : training.durationEn;

              return (
                <article
                  key={training.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/40"
                >
                  {training.imageUrl ? (
                    <div className="relative aspect-[16/9] overflow-hidden bg-muted">
                      <img
                        src={training.imageUrl}
                        alt={title}
                        className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {training.featured && (
                        <Badge className="absolute left-3 top-3 gap-1">
                          <Sparkles className="size-3" />
                          {t({ fr: "À la une", en: "Featured" })}
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <div className="relative flex aspect-[16/9] items-end bg-gradient-to-br from-ink via-ink to-primary/80 p-5 text-ink-foreground">
                      <GraduationCap
                        className="absolute right-5 top-5 size-12 opacity-15"
                        aria-hidden
                      />
                      {training.featured && (
                        <Badge className="absolute left-4 top-4 gap-1">
                          <Sparkles className="size-3" />
                          {t({ fr: "À la une", en: "Featured" })}
                        </Badge>
                      )}
                      <span className="text-xs font-semibold uppercase tracking-widest text-brand-orange">
                        {training.category}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{training.category}</Badge>
                      <Badge variant="outline">{trainingLevelLabel(training.level, lang)}</Badge>
                    </div>

                    <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight">
                      <Link
                        to="/training/$slug"
                        params={{ slug: training.slug }}
                        className="hover:text-primary"
                      >
                        {title}
                      </Link>
                    </h2>

                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {summary}
                    </p>

                    <dl className="mt-5 grid grid-cols-2 gap-2 border-t pt-4 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Clock className="size-3.5 text-primary" aria-hidden />
                        <span className="truncate">{duration}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-primary" aria-hidden />
                        <span className="truncate">
                          {trainingFormatLabel(training.format, lang)}
                        </span>
                      </div>
                      {training.nextSession && (
                        <div className="col-span-2 flex items-center gap-1.5">
                          <Calendar className="size-3.5 text-brand-orange-ink" aria-hidden />
                          <span className="truncate">
                            {t({ fr: "Prochaine session :", en: "Next session:" })}{" "}
                            {training.nextSession}
                          </span>
                        </div>
                      )}
                    </dl>

                    <div className="mt-5 flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold text-foreground">
                        {training.priceLabel || t({ fr: "Sur devis", en: "On quote" })}
                      </span>
                      <Button asChild size="sm" variant="ghost" className="gap-1.5">
                        <Link to="/training/$slug" params={{ slug: training.slug }}>
                          {t({ fr: "Voir le programme", en: "View syllabus" })}
                          <ArrowRight className="size-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Section>

      <FinalCta />
    </>
  );
}
