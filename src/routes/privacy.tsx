import { createFileRoute } from "@tanstack/react-router";
import { PageHero, Section } from "@/components/site/sections";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: pageMeta(
      "Politique de confidentialité",
      "How QUOREICH GROUP handles personal data submitted through this website.",
      "/privacy",
    ),
    links: pageLinks("/privacy"),
  }),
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
        <div className="max-w-3xl space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Responsable du traitement", en: "Data controller" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "QUOREICH GROUP SARL, société technologique basée au Burkina Faso, détermine les finalités et les moyens de traitement des données collectées sur ce site.",
                en: "QUOREICH GROUP SARL, a technology company based in Burkina Faso, determines the purposes and means of the data collected through this website.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Données collectées", en: "Data collected" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Nous pouvons collecter votre identité, votre entreprise, vos coordonnées professionnelles, le pays, le type de demande et le contenu de votre message lorsque vous utilisez nos formulaires.",
                en: "We may collect your name, company, business contact details, country, inquiry type and message content when you use our forms.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Finalités et base du traitement", en: "Purposes and legal basis" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Les données sont utilisées pour répondre à vos demandes, préparer des propositions, assurer le suivi commercial et améliorer nos services. Le traitement repose sur votre consentement, nos démarches précontractuelles ou contractuelles et notre intérêt légitime à gérer les demandes adressées à l'entreprise.",
                en: "Data is used to answer inquiries, prepare proposals, provide follow-up and improve our services. Processing is based on consent, pre-contractual or contractual steps, or our legitimate interest in managing business inquiries.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Partage et conservation", en: "Sharing and retention" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Les données ne sont pas vendues. Elles peuvent être accessibles uniquement aux équipes autorisées et aux prestataires techniques nécessaires à leur traitement, sous obligation de confidentialité. Elles sont conservées pendant la durée nécessaire aux finalités annoncées et aux obligations légales applicables.",
                en: "Data is not sold. It may be accessed only by authorised teams and technical providers necessary for its processing, under confidentiality obligations. It is retained only as long as needed for the stated purposes and applicable legal obligations.",
              })}
            </p>
          </section>
          <section>
            <h2 className="text-lg font-semibold text-foreground">
              {t({ fr: "Vos droits", en: "Your rights" })}
            </h2>
            <p className="mt-2">
              {t({
                fr: "Selon la loi applicable, vous pouvez demander l'accès, la rectification, la suppression, la limitation ou l'opposition au traitement de vos données. Pour exercer vos droits, contactez QUOREICH GROUP via la page Contact.",
                en: "Subject to applicable law, you may request access, correction, deletion, restriction or objection to the processing of your data. To exercise these rights, contact QUOREICH GROUP through the Contact page.",
              })}
            </p>
          </section>
        </div>
      </Section>
    </>
  );
}
