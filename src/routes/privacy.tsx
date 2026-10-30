import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/sections";
import { useT } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: pageMeta("Politique de confidentialité", "How QUOREICH GROUP handles personal data submitted through this website.") }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Légal", en: "Legal" })}
        title={t({ fr: "Politique de confidentialité", en: "Privacy policy" })}
        text={t({
          fr: "Les informations transmises via nos formulaires servent uniquement à répondre à votre demande. Elles ne sont ni vendues ni partagées avec des tiers.",
          en: "Information sent through our forms is used only to answer your request. It is never sold or shared with third parties.",
        })}
      />
      <Section>
        <p className="max-w-2xl text-sm text-muted-foreground">
          {t({
            fr: "Version provisoire — le texte définitif sera validé par QUOREICH GROUP SARL avant la mise en ligne.",
            en: "Draft version — the final text will be approved by QUOREICH GROUP SARL before launch.",
          })}
        </p>
      </Section>
    </>
  );
}
