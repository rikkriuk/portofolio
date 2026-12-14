import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "portfolio_theme_v1";

function applyThemeToDom(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
}

function readInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "dark" || saved === "light") {
      applyThemeToDom(saved);
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  applyThemeToDom("light");
  return "light";
}

let currentTheme: Theme = readInitialTheme();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((cb) => cb());
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTheme(): Theme {
  return currentTheme;
}

export function setTheme(next: Theme): void {
  if (next === currentTheme) return;
  currentTheme = next;
  applyThemeToDom(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }
  notify();
}

export function toggleTheme(): void {
  setTheme(currentTheme === "light" ? "dark" : "light");
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getTheme);
  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
}
