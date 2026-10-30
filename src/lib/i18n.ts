import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Lang = "fr" | "en";

/** A piece of copy available in both website languages. */
export type Bi = { fr: string; en: string };

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

// French is the default language (headquarters in Burkina Faso).
export const useLangStore = create<LangState>()(
  persist(
    (set) => ({
      lang: "fr",
      setLang: (lang) => set({ lang }),
    }),
    { name: "quoreich-lang", skipHydration: true },
  ),
);

export function useLang(): Lang {
  return useLangStore((s) => s.lang);
}

/** Returns a translator for bilingual copy in the active language. */
export function useT(): (copy: Bi) => string {
  const lang = useLang();
  return (copy) => copy[lang];
}
