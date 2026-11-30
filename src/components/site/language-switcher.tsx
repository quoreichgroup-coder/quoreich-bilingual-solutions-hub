import { useEffect } from "react";
import { useLangStore, type Lang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const options: Lang[] = ["fr", "en"];

export function LanguageSwitcher({ className }: { className?: string }) {
  const lang = useLangStore((s) => s.lang);
  const setLang = useLangStore((s) => s.setLang);

  useEffect(() => {
    void useLangStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  return (
    <div
      role="group"
      aria-label="Language / Langue"
      className={cn("inline-flex rounded-md border bg-card p-0.5 text-xs font-semibold", className)}
    >
      {options.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => setLang(option)}
          aria-pressed={lang === option}
          className={cn(
            "rounded px-2.5 py-1 uppercase transition-colors",
            lang === option
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
