import { useServerFn } from "@tanstack/react-start";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2, Wrench } from "lucide-react";
import { useState, type FormEvent } from "react";
import { PageHero, Section } from "@/components/site/sections";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { analyzeMaintenanceNeeds } from "@/lib/needs-analysis.functions";
import type { NeedsAnalysisError, NeedsAnalysisResult } from "@/lib/ai/needs-analysis.server";
import { useLang, useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";
import { useSiteContent } from "@/lib/site-content";

export const Route = createFileRoute("/needs-analysis")({
  head: () => ({
    meta: pageMeta(
      "Needs analysis",
      "Describe your maintenance needs and get AI-powered recommendations for QUOREICH GROUP services and solutions.",
      "/needs-analysis",
    ),
    links: pageLinks("/needs-analysis"),
  }),
  component: NeedsAnalysisRoute,
});

type AnalysisState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; result: NeedsAnalysisResult }
  | { status: "error"; error: NeedsAnalysisError | "invalid" };

const errorCopy: Record<NeedsAnalysisError | "invalid", { fr: string; en: string }> = {
  invalid: {
    fr: "Décrivez votre besoin en au moins 20 caractères.",
    en: "Please describe your need in at least 20 characters.",
  },
  config: {
    fr: "Le service d'analyse n'est pas configuré. Contactez-nous directement.",
    en: "The analysis service is not configured. Please contact us directly.",
  },
  credits: {
    fr: "Le service d'analyse est temporairement indisponible. Réessayez plus tard ou contactez-nous.",
    en: "The analysis service is temporarily unavailable. Please try again later or contact us.",
  },
  denied: {
    fr: "Le service d'analyse est indisponible pour le moment. Contactez-nous directement.",
    en: "The analysis service is currently unavailable. Please contact us directly.",
  },
  unavailable: {
    fr: "Le service est momentanément saturé. Réessayez dans quelques instants.",
    en: "The service is momentarily busy. Please try again in a few moments.",
  },
  failed: {
    fr: "L'analyse n'a pas abouti. Réessayez ou précisez votre description.",
    en: "The analysis did not complete. Please try again or add more detail.",
  },
};

function NeedsAnalysisRoute() {
  const t = useT();
  const { needsAnalysisEnabled } = useSiteContent().settings;
  if (needsAnalysisEnabled) return <NeedsAnalysisPage />;
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Analyse des besoins", en: "Needs analysis" })}
        title={t({ fr: "Bientôt disponible", en: "Coming soon" })}
        text={t({
          fr: "Cet outil n'est pas encore ouvert. Décrivez-nous votre besoin, nous vous répondrons directement.",
          en: "This tool is not open yet. Tell us what you need and we will reply directly.",
        })}
      />
      <Section>
        <Button asChild size="lg">
          <Link to="/contact">{t({ fr: "Nous contacter", en: "Contact us" })}</Link>
        </Button>
      </Section>
    </>
  );
}

function NeedsAnalysisPage() {
  const t = useT();
  const lang = useLang();
  const runAnalysis = useServerFn(analyzeMaintenanceNeeds);
  const [state, setState] = useState<AnalysisState>({ status: "idle" });
  const [description, setDescription] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 20) {
      setState({ status: "error", error: "invalid" });
      return;
    }
    setState({ status: "loading" });
    try {
      const response = await runAnalysis({ data: { description: trimmed, lang } });
      if (response.ok) {
        setState({ status: "done", result: response.result });
      } else {
        setState({ status: "error", error: response.error });
      }
    } catch {
      setState({ status: "error", error: "failed" });
    }
  }

  const loading = state.status === "loading";

  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Analyse des besoins", en: "Needs analysis" })}
        title={t({
          fr: "Décrivez vos besoins de maintenance",
          en: "Describe your maintenance needs",
        })}
        text={t({
          fr: "Notre assistant analyse votre situation et vous oriente vers les services et solutions QUOREICH GROUP les plus pertinents.",
          en: "Our assistant reviews your situation and points you to the most relevant QUOREICH GROUP services and solutions.",
        })}
      />
      <Section>
        <div className="mx-auto max-w-3xl">
          <form
            onSubmit={onSubmit}
            className="grid gap-5 rounded-xl border bg-card p-6 shadow-card md:p-10"
          >
            <div className="space-y-2">
              <Label htmlFor="description">
                {t({ fr: "Votre contexte et vos besoins", en: "Your context and needs" })}
              </Label>
              <Textarea
                id="description"
                name="description"
                rows={7}
                required
                minLength={20}
                maxLength={4000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t({
                  fr: "Exemple : nous gérons un parc de 40 engins sur deux sites miniers, l'historique des interventions est dispersé entre Excel et le papier, et nous subissons des arrêts non planifiés…",
                  en: "Example: we manage a fleet of 40 machines across two mining sites, intervention history is scattered between spreadsheets and paper, and we suffer unplanned downtime…",
                })}
              />
              <p className="text-xs text-muted-foreground">
                {t({
                  fr: "Les recommandations générées par l'IA sont indicatives et ne remplacent pas un échange avec nos équipes.",
                  en: "AI-generated recommendations are indicative and do not replace a conversation with our teams.",
                })}
              </p>
            </div>
            <div>
              <Button type="submit" size="lg" disabled={loading}>
                {loading && <Loader2 className="animate-spin" />}
                {loading
                  ? t({ fr: "Analyse en cours…", en: "Analysing…" })
                  : t({ fr: "Obtenir des recommandations", en: "Get recommendations" })}
              </Button>
              {state.status === "error" && (
                <p role="alert" className="mt-4 text-sm text-destructive">
                  {t(errorCopy[state.error])}
                </p>
              )}
            </div>
          </form>

          {state.status === "done" && (
            <div className="mt-10 space-y-6" aria-live="polite">
              <div className="rounded-xl border bg-card p-6 shadow-card md:p-8">
                <h2 className="text-lg font-semibold">{t({ fr: "Synthèse", en: "Summary" })}</h2>
                <p className="mt-2 text-muted-foreground">{state.result.summary}</p>
              </div>
              <ul className="grid gap-4">
                {state.result.recommendations.map((rec, index) => (
                  <li
                    key={`${rec.kind}-${rec.title}-${index}`}
                    className="rounded-xl border bg-card p-6 shadow-card"
                  >
                    <div className="flex items-start gap-3">
                      <Wrench className="mt-1 size-5 shrink-0 text-primary" />
                      <div>
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          {rec.kind === "solution"
                            ? t({ fr: "Solution", en: "Solution" })
                            : t({ fr: "Service", en: "Service" })}
                        </p>
                        <h3 className="mt-1 font-semibold">{rec.title}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">{rec.reason}</p>
                        <Button asChild variant="link" className="mt-2 h-auto p-0">
                          <Link to={rec.link}>{t({ fr: "En savoir plus", en: "Learn more" })}</Link>
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="rounded-xl border bg-muted/50 p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  {t({
                    fr: "Envie d'aller plus loin ? Parlons de votre projet.",
                    en: "Want to go further? Let's talk about your project.",
                  })}
                </p>
                <Button asChild className="mt-4">
                  <Link to="/contact">{t({ fr: "Nous contacter", en: "Contact us" })}</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}
