import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ui } from "@/content/site";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function Section({
  children,
  className,
  id,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} className={cn("py-20 md:py-28", className)}>
      <div className="container-page">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  text,
  align = "left",
  inverse = false,
}: {
  eyebrow?: string;
  title: string;
  text?: string;
  align?: "left" | "center";
  inverse?: boolean;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && <p className={cn("eyebrow", inverse && "text-brand-orange")}>{eyebrow}</p>}
      <h2
        className={cn(
          "mt-3 text-3xl font-bold tracking-tight md:text-4xl",
          inverse && "text-ink-foreground",
        )}
      >
        {title}
      </h2>
      {text && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed md:text-lg",
            inverse ? "text-ink-muted" : "text-muted-foreground",
          )}
        >
          {text}
        </p>
      )}
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text: string;
}) {
  return (
    <section className="relative overflow-hidden border-b bg-card">
      <div
        className="bg-grid absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent)]"
        aria-hidden
      />
      <div className="container-page relative py-20 md:py-28">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold leading-tight tracking-tight md:text-6xl">
          {title}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </section>
  );
}

export function FinalCta() {
  const t = useT();
  return (
    <section className="bg-ink">
      <div className="container-page flex flex-col items-start gap-8 py-20 md:flex-row md:items-center md:justify-between md:py-24">
        <div className="max-w-xl">
          <h2 className="font-display text-3xl font-semibold text-ink-foreground md:text-5xl">
            {t({ fr: "Construisons la suite.", en: "Let's build what's next." })}
          </h2>
          <p className="mt-4 text-ink-muted">
            {t({
              fr: "Parlez-nous de vos enjeux et voyons comment la technologie peut servir vos objectifs.",
              en: "Tell us about your business challenges and explore how technology can support your goals.",
            })}
          </p>
        </div>
        <Button asChild variant="accent" size="lg">
          <Link to="/contact">{t(ui.startConversation)}</Link>
        </Button>
      </div>
    </section>
  );
}
