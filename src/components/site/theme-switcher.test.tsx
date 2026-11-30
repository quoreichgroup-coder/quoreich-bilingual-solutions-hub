import { act, fireEvent, render, screen } from "@testing-library/react";
import { useLangStore } from "@/lib/i18n";
import { useThemeStore } from "@/lib/theme";
import { ThemeSwitcher } from "./theme-switcher";

describe("ThemeSwitcher", () => {
  beforeEach(() => {
    localStorage.clear();
    useLangStore.setState({ lang: "fr" });
    useThemeStore.setState({ theme: "light" });
  });

  it("toggles the persisted theme and translates its accessible label", () => {
    render(<ThemeSwitcher />);

    fireEvent.click(screen.getByRole("button", { name: "Passer au thème sombre" }));

    expect(useThemeStore.getState().theme).toBe("dark");
    expect(screen.getByRole("button", { name: "Passer au thème clair" })).toBeInTheDocument();
    expect(localStorage.getItem("quoreich-theme")).toContain('"theme":"dark"');

    act(() => useLangStore.setState({ lang: "en" }));
    expect(screen.getByRole("button", { name: "Switch to light theme" })).toBeInTheDocument();
  });
});
