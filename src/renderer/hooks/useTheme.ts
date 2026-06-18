import { useCallback, useEffect, useState } from "react";
import { getStorageItem, setStorageItem } from "../lib/storage";

export type Theme = "dark" | "light";

function effectiveTheme(): Theme {
  const override = getStorageItem("theme", null);
  if (override === "dark" || override === "light") return override;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyThemeClass(theme: Theme): void {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.classList.toggle("light", theme === "light");
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(() => {
    const t = effectiveTheme();
    applyThemeClass(t);
    return t;
  });

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!getStorageItem("theme", null)) {
        const next = effectiveTheme();
        applyThemeClass(next);
        setThemeState(next);
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setStorageItem("theme", next);
    applyThemeClass(next);
    setThemeState(next);
  }, [theme]);

  return { theme, toggleTheme };
}
