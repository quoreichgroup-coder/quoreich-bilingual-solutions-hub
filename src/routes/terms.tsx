import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/sections";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: pageMeta(
      "Conditions d'utilisation",
      "Terms of use for the QUOREICH GROUP website.",
      "/terms",
    ),
    links: pageLinks("/terms"),
  }),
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
        <div className="max-w-3xl space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Objet du site", en: "Website purpose" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Ce site présente les activités, solutions et services de QUOREICH GROUP SARL. Les contenus ont une vocation générale et ne constituent pas une offre contractuelle ni un conseil professionnel.",
                en: "This website presents the activities, solutions and services of QUOREICH GROUP SARL. The content is general in nature and does not constitute a contractual offer or professional advice.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Utilisation acceptable", en: "Acceptable use" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Vous vous engagez à utiliser le site de façon loyale, à ne pas compromettre sa sécurité, sa disponibilité ou son intégrité, et à ne pas utiliser son contenu à des fins illicites.",
                en: "You agree to use the website lawfully, not to compromise its security, availability or integrity, and not to use its content for unlawful purposes.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Propriété intellectuelle", en: "Intellectual property" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Les marques, textes, visuels, interfaces et éléments techniques présentés sont protégés par les droits applicables et demeurent la propriété de QUOREICH GROUP SARL ou de leurs titulaires. Toute reproduction ou exploitation non autorisée est interdite.",
                en: "The trademarks, texts, visuals, interfaces and technical elements displayed are protected by applicable rights and remain the property of QUOREICH GROUP SARL or their respective owners. Unauthorized reproduction or use is prohibited.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Disponibilité et responsabilité", en: "Availability and liability" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "QUOREICH GROUP met en œuvre des moyens raisonnables pour maintenir le site accessible et les informations à jour. Des interruptions ou erreurs peuvent toutefois intervenir. Dans les limites autorisées par la loi, QUOREICH GROUP SARL ne garantit pas l'exactitude exhaustive ni la disponibilité permanente du contenu.",
                en: "QUOREICH GROUP uses reasonable efforts to keep the website accessible and information current. Interruptions or errors may occur. To the extent permitted by law, QUOREICH GROUP SARL does not guarantee complete accuracy or continuous availability of the content.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Droit applicable", en: "Applicable law" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Les présentes conditions sont soumises aux règles applicables au Burkina Faso, sous réserve des dispositions impératives locales ou internationales.",
                en: "These terms are governed by the rules applicable in Burkina Faso, subject to mandatory local or international provisions.",
              })}
            </p>
          </section>
        </div>
      </Section>
    </>
  );
}
