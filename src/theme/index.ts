import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

export type Theme = "light" | "dark";

export type ThemeOrigin = {
  x: number;
  y: number;
};

type ThemeOriginInput =
  | ThemeOrigin
  | {
      currentTarget?: EventTarget | null;
      clientX?: number;
      clientY?: number;
    };

const STORAGE_KEY = "portfolio_theme_v1";

function applyThemeToDom(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
}

let currentTheme: Theme = "light";
const listeners = new Set<() => void>();

export function getThemeByLocalTime(date: Date = new Date()): Theme {
  const hour = date.getHours();
  return hour >= 6 && hour < 18 ? "light" : "dark";
}

export function hydrateThemePreference(): void {
  if (typeof window === "undefined") return;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const resolved: Theme =
      saved === "dark" || saved === "light" ? saved : getThemeByLocalTime();
    applyThemeToDom(resolved);
    if (resolved !== currentTheme) {
      currentTheme = resolved;
      notify();
    }
  } catch {
    const fallback = getThemeByLocalTime();
    applyThemeToDom(fallback);
    if (fallback !== currentTheme) {
      currentTheme = fallback;
      notify();
    }
  }
}

function getServerTheme(): Theme {
  return "light";
}

function notify() {
  listeners.forEach((cb) => cb());
}

function resolveOrigin(input?: ThemeOriginInput): ThemeOrigin {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  if (input && "x" in input && "y" in input) {
    return { x: input.x, y: input.y };
  }
  if (input && "currentTarget" in input && input.currentTarget instanceof HTMLElement) {
    const rect = input.currentTarget.getBoundingClientRect();
    if (rect.width > 0 || rect.height > 0) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }
  if (
    input &&
    "clientX" in input &&
    typeof input.clientX === "number" &&
    typeof input.clientY === "number" &&
    (input.clientX > 0 || input.clientY > 0)
  ) {
    return { x: input.clientX, y: input.clientY };
  }
  return { x: Math.round(window.innerWidth * 0.72), y: 36 };
}

function commitTheme(next: Theme): void {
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

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTheme(): Theme {
  return currentTheme;
}

export function setTheme(next: Theme, originInput?: ThemeOriginInput): void {
  if (next === currentTheme) return;

  if (typeof document === "undefined" || typeof window === "undefined") {
    commitTheme(next);
    return;
  }

  const prefersReducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const docWithVT = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (prefersReducedMotion || typeof docWithVT.startViewTransition !== "function") {
    commitTheme(next);
    return;
  }

  const { x, y } = resolveOrigin(originInput);
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--theme-wave-x", `${x.toFixed(1)}px`);
  rootStyle.setProperty("--theme-wave-y", `${y.toFixed(1)}px`);
  rootStyle.setProperty("--theme-wave-r", `${Math.ceil(endRadius)}px`);

  document.documentElement.classList.add("theme-wave-active");
  try {
    const transition = docWithVT.startViewTransition(() => {
      flushSync(() => {
        commitTheme(next);
      });
    });
    transition.finished
      .catch(() => {})
      .finally(() => {
        document.documentElement.classList.remove("theme-wave-active");
      });
  } catch {
    document.documentElement.classList.remove("theme-wave-active");
    commitTheme(next);
  }
}

export function toggleTheme(originInput?: ThemeOriginInput): void {
  setTheme(currentTheme === "light" ? "dark" : "light", originInput);
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  return {
    theme,
    isDark: theme === "dark",
    setTheme,
    toggleTheme,
  };
}
