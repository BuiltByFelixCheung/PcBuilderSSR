import { useEffect, useState } from "react";

const STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

export type Theme = "light" | "dark";

function storedTheme(): Theme | null {
  if (typeof window === "undefined") return null;

  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

function systemTheme(): Theme {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return "light";
  }
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

const FAVICON: Record<Theme, string> = {
  light: "/favicon.svg",
  dark: "/favicon-dark.svg",
};

function applyFavicon(theme: Theme) {
  const href = FAVICON[theme];
  const current = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (current?.getAttribute("href") === href) return;

  const link = document.createElement("link");
  link.rel = "icon";
  link.type = "image/svg+xml";
  link.setAttribute("href", href);
  if (current) {
    current.replaceWith(link);
  } else {
    document.head.appendChild(link);
  }
}

function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;

  document.documentElement.classList.toggle("dark", theme === "dark");
  applyFavicon(theme);
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  const [isThemeLoaded, setIsThemeLoaded] = useState(false);

  // Browser preferences cannot be read until after hydration.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setTheme(storedTheme() ?? systemTheme());
    setIsThemeLoaded(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!isThemeLoaded) return;
    applyTheme(theme);
  }, [isThemeLoaded, theme]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      if (storedTheme() == null) setTheme(systemTheme());
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  function persistTheme(next: Theme) {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* localStorage can be unavailable in restricted browsing contexts */
      }
    }
    setTheme(next);
  }

  return { theme, setTheme: persistTheme };
}
