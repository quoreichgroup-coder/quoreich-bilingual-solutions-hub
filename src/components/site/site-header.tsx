import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { nav, ui } from "@/content/site";
import { useT } from "@/lib/i18n";
import { useSiteContent } from "@/lib/site-content";
import { LanguageSwitcher } from "./language-switcher";
import { Logo } from "./logo";
import { ThemeSwitcher } from "./theme-switcher";

export function SiteHeader() {
  const t = useT();
  const { needsAnalysisEnabled } = useSiteContent().settings;
  const links = nav.filter((item) => needsAnalysisEnabled || item.to !== "/needs-analysis");
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        {t({ fr: "Aller au contenu principal", en: "Skip to main content" })}
      </a>
      <div className="container-page flex h-16 items-center justify-between gap-4 md:h-20">
        <Link to="/" aria-label="QUOREICH GROUP" className="shrink-0">
          <Logo className="h-9 md:h-11" />
        </Link>

        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label={t({ fr: "Navigation principale", en: "Main navigation" })}
        >
          {links.slice(1).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="relative whitespace-nowrap rounded-md px-2 xl:px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground after:absolute after:inset-x-2 xl:after:inset-x-3 after:bottom-0.5 after:h-0.5 after:scale-x-0 after:rounded-full after:bg-primary after:transition-transform after:duration-200"
              activeProps={{ className: "text-primary after:scale-x-100" }}
            >
              {t(item.label)}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <Button asChild>
            <Link to="/contact">{t(ui.talk)}</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher />
          <ThemeSwitcher />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label={t(ui.menu)}>
                <Menu />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="sr-only">{t(ui.menu)}</SheetTitle>
              <nav
                className="mt-8 flex flex-col gap-1"
                aria-label={t({ fr: "Navigation mobile", en: "Mobile navigation" })}
              >
                {links.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className="rounded-md px-3 py-3 text-base font-medium hover:bg-accent"
                    activeProps={{ className: "text-primary" }}
                    activeOptions={{ exact: item.to === "/" }}
                  >
                    {t(item.label)}
                  </Link>
                ))}
              </nav>
              <Button asChild className="mt-6 w-full">
                <Link to="/contact" onClick={() => setOpen(false)}>
                  {t(ui.talk)}
                </Link>
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
