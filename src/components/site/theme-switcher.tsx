import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";
import { useThemeStore } from "@/lib/theme";

export function ThemeSwitcher() {
  const lang = useLang();
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const label =
    theme === "dark"
      ? lang === "fr"
        ? "Passer au thème clair"
        : "Switch to light theme"
      : lang === "fr"
        ? "Passer au thème sombre"
        : "Switch to dark theme";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
