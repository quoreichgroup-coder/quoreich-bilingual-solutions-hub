import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Check } from "lucide-react";
import { FinalCta, Section, SectionHeading } from "@/components/site/sections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ui } from "@/content/site";
import { useLang, useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import { fetchPublishedSolution, solutionStatusLabel } from "@/lib/solutions";

export const Route = createFileRoute("/solutions/$slug")({
  loader: async ({ params }) => {
    try {
      return await fetchPublishedSolution(params.slug);
    } catch (error) {
      if (error instanceof Error && error.name === "NotFoundError") {
        throw notFound();
      }
      throw error;
    }
  },
  head: ({ loaderData, params }) => ({
    meta: pageMeta(
      loaderData?.seoTitleFr || loaderData?.nameFr || "Solution",
      loaderData?.seoDescriptionFr || loaderData?.summaryFr || "",
      `/solutions/${params.slug}`,
    ),
    links: pageLinks(`/solutions/${params.slug}`),
  }),
  component: SolutionDetailPage,
});

function SolutionDetailPage() {
  const solution = Route.useLoaderData();
  const lang = useLang();
  const t = useT();
  const name = lang === "fr" ? solution.nameFr : solution.nameEn;
  const summary = lang === "fr" ? solution.summaryFr : solution.summaryEn;
  const audience = lang === "fr" ? solution.audienceFr : solution.audienceEn;
  const problem = lang === "fr" ? solution.problemFr : solution.problemEn;
  const value = lang === "fr" ? solution.valuePropFr : solution.valuePropEn;
  const features = lang === "fr" ? solution.featuresFr : solution.featuresEn;
  const benefits = lang === "fr" ? solution.benefitsFr : solution.benefitsEn;

  return (
    <>
      <section className="bg-ink">
        <div className="container-page py-16 md:py-24">
          <Button asChild variant="inverse" size="sm">
            <Link to="/solutions">
              <ArrowLeft data-icon="inline-start" />{" "}
              {t({ fr: "Toutes les solutions", en: "All solutions" })}
            </Link>
          </Button>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <p className="eyebrow text-brand-orange">
              {t({ fr: "Solution QUOREICH", en: "QUOREICH solution" })}
            </p>
            <Badge variant="outline" className="border-ink-border text-ink-foreground">
              {solutionStatusLabel(solution.status, lang)}
            </Badge>
          </div>
          <h1 className="mt-4 font-display text-4xl font-semibold text-ink-foreground md:text-6xl">
            {name}
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-muted">{summary}</p>
          <Button asChild variant="accent" size="lg" className="mt-8">
            <Link to="/contact" search={{ type: solution.ctaType === "DEMO" ? "demo" : "general" }}>
              {solution.ctaType === "DEMO" ? t(ui.requestDemo) : t(ui.contactUs)}
            </Link>
          </Button>
        </div>
      </section>

      {solution.imageUrl && (
        <div className="container-page -mt-2">
          <img
            src={solution.imageUrl}
            alt={name}
            className="max-h-[34rem] w-full rounded-2xl object-cover"
          />
        </div>
      )}

      <Section>
        <SectionHeading
          eyebrow={t({ fr: "Pour qui", en: "Who it is for" })}
          title={t({ fr: "Conçue pour vos enjeux", en: "Designed around your needs" })}
        />
        <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">{audience}</p>
      </Section>

      <Section className="border-y bg-card">
        <div className="grid gap-12 md:grid-cols-2">
          <div>
            <p className="eyebrow">{t({ fr: "Le défi", en: "The challenge" })}</p>
            <h2 className="mt-3 font-display text-2xl font-semibold">
              {t({ fr: "Le problème", en: "The problem" })}
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{problem}</p>
          </div>
          <div>
            <p className="eyebrow">{t({ fr: "Notre approche", en: "Our approach" })}</p>
            <h2 className="mt-3 font-display text-2xl font-semibold">
              {t({ fr: "La proposition de valeur", en: "The value proposition" })}
            </h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{value}</p>
          </div>
        </div>
      </Section>

      <Section>
        <div className="grid gap-12 md:grid-cols-2">
          <ListBlock title={t({ fr: "Fonctionnalités", en: "Features" })} items={features} />
          <ListBlock title={t({ fr: "Bénéfices", en: "Benefits" })} items={benefits} />
        </div>
      </Section>
      <FinalCta />
    </>
  );
}

function ListBlock({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <ul className="mt-5 grid gap-3">
        {items.map((item, index) => (
          <li key={`${index}-${item}`} className="flex gap-3 rounded-lg border bg-card p-4">
            <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
