import { Link } from "@tanstack/react-router";
import { useT } from "@/lib/i18n";
import { phoneHref, useSiteContent } from "@/lib/site-content";
import { Logo } from "./logo";

export function SiteFooter() {
  const t = useT();
  const { settings } = useSiteContent();
  const year = new Date().getFullYear();

  const columns = [
    {
      title: { fr: "Solutions", en: "Solutions" },
      links: [
        { to: "/solutions/quoreich-eam", label: { fr: "QUOREICH EAM", en: "QUOREICH EAM" } },
        { to: "/solutions", label: { fr: "Toutes les solutions", en: "All solutions" } },
      ],
    },
    {
      title: { fr: "Entreprise", en: "Company" },
      links: [
        { to: "/services", label: { fr: "Services", en: "Services" } },
        { to: "/industries", label: { fr: "Secteurs", en: "Industries" } },
        { to: "/about", label: { fr: "À propos", en: "About us" } },
        { to: "/contact", label: { fr: "Contact", en: "Contact" } },
      ],
    },
    {
      title: { fr: "Légal", en: "Legal" },
      links: [
        { to: "/privacy", label: { fr: "Politique de confidentialité", en: "Privacy policy" } },
        { to: "/terms", label: { fr: "Conditions d'utilisation", en: "Terms of use" } },
      ],
    },
  ] as const;

  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="container-page grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Logo variant="white" className="h-12" />
          <p className="mt-5 text-sm leading-relaxed text-ink-muted">
            {t({
              fr: "Société technologique basée au Burkina Faso, spécialisée dans les logiciels d'entreprise et les services numériques.",
              en: "Burkina Faso-based technology company focused on enterprise software and digital services.",
            })}
          </p>
          <p className="mt-4 text-sm text-ink-muted">quoreichgroup.bf · Burkina Faso</p>
          <ul className="mt-4 space-y-2 text-sm text-ink-muted">
            <li>
              <a
                href={`mailto:${settings.email}`}
                className="transition-colors hover:text-ink-foreground"
              >
                {settings.email}
              </a>
            </li>
            {settings.phones.map((phone) => (
              <li key={phone}>
                <a href={phoneHref(phone)} className="transition-colors hover:text-ink-foreground">
                  {phone}
                </a>
              </li>
            ))}
          </ul>
        </div>
        {columns.map((col) => (
          <div key={col.title.en}>
            <h2 className="text-sm font-semibold">{t(col.title)}</h2>
            <ul className="mt-4 space-y-3">
              {col.links.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="text-sm text-ink-muted transition-colors hover:text-ink-foreground"
                  >
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-ink-border">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-ink-muted md:flex-row md:justify-between">
          <span>
            © {year} QUOREICH GROUP SARL.{" "}
            {t({ fr: "Tous droits réservés.", en: "All rights reserved." })}
          </span>
          <span className="text-brand-orange">Intelligence Beyond Boundaries</span>
        </div>
      </div>
    </footer>
  );
}
