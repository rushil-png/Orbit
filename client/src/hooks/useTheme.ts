import { useEffect, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "orbit-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const listeners = new Set<() => void>();

function getStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    // Storage can be blocked (private mode, strict browser settings).
    return null;
  }
}

// A saved choice wins; otherwise follow the operating system setting.
function getTheme(): Theme {
  return getStoredTheme() ?? (window.matchMedia(DARK_QUERY).matches ? "dark" : "light");
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia(DARK_QUERY);
  // Only react to OS changes while the user has not picked a theme themselves.
  const onSystemChange = () => {
    if (!getStoredTheme()) listener();
  };
  media.addEventListener("change", onSystemChange);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onSystemChange);
  };
}

export function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Ignore: the theme still changes for this session.
  }
  applyTheme(theme);
  listeners.forEach((listener) => listener());
}

// Shared store, so every component using this hook stays in sync.
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, (): Theme => "light");

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  return {
    theme,
    toggleTheme: () => setTheme(theme === "dark" ? "light" : "dark"),
  };
}
