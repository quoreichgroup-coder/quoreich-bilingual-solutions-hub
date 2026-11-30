import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { FinalCta, PageHero, Section } from "@/components/site/sections";
import { services } from "@/content/site";
import { useT } from "@/lib/i18n";
import { pageLinks, pageMeta } from "@/lib/seo";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: pageMeta(
      "Services",
      "IT consulting, software development, ERP integration, data analytics, automation and technical support by QUOREICH GROUP.",
      "/services",
    ),
    links: pageLinks("/services"),
  }),
  component: ServicesPage,
});

function ServicesPage() {
  const t = useT();
  return (
    <>
      <PageHero
        eyebrow={t({ fr: "Services", en: "Services" })}
        title={t({
          fr: "Un accompagnement technologique de bout en bout",
          en: "End-to-end technology support",
        })}
        text={t({
          fr: "Du conseil à la mise en production, nous vous aidons à moderniser vos systèmes et vos processus.",
          en: "From consulting to production, we help you modernise your systems and processes.",
        })}
      />
      <Section>
        <div className="grid gap-6 md:grid-cols-2">
          {services.map((s, i) => (
            <article key={s.title.en} className="rounded-xl border bg-card p-7 shadow-card">
              <span className="text-xs font-semibold text-brand-orange-ink">0{i + 1}</span>
              <h2 className="mt-2 text-xl font-semibold">{t(s.title)}</h2>
              <p className="mt-3 text-muted-foreground">{t(s.text)}</p>
              <ul className="mt-5 space-y-2">
                {s.points.map((p) => (
                  <li key={p.en} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-primary" aria-hidden /> {t(p)}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </Section>
      <FinalCta />
    </>
  );
}
