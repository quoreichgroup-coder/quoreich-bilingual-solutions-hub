import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/sections";
import { useT } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: pageMeta("Conditions d'utilisation", "Terms of use for the QUOREICH GROUP website.") }),
  component: TermsPage,
});

function TermsPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Légal", en: "Legal" })}
        title={t({ fr: "Conditions d'utilisation", en: "Terms of use" })}
        text={t({
          fr: "Ce site présente les activités de QUOREICH GROUP SARL. Son contenu est fourni à titre informatif.",
          en: "This website presents the activities of QUOREICH GROUP SARL. Its content is provided for information purposes.",
        })}
      />
      <Section>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t({
            fr: "Version provisoire — le texte définitif sera validé avant la mise en ligne.",
            en: "Draft version — the final text will be approved before launch.",
          })}
        </p>
      </Section>
    </>
  );
}
