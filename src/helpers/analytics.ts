import { resolveApiBase } from "../content/apiBase";

export const AnalyticsEventType = {
  PAGE_VIEW: "PAGE_VIEW",
  CLICK: "CLICK",
  NAV_CLICK: "NAV_CLICK",
  PROJECT_CLICK: "PROJECT_CLICK",
  SOCIAL_CLICK: "SOCIAL_CLICK",
  RESUME_VIEW: "RESUME_VIEW",
  RESUME_DOWNLOAD: "RESUME_DOWNLOAD",
  CONTACT_SUBMIT: "CONTACT_SUBMIT",
  THEME_TOGGLE: "THEME_TOGGLE",
  LANG_TOGGLE: "LANG_TOGGLE",
  SOUND_TOGGLE: "SOUND_TOGGLE",
  TOGGLE_3D: "TOGGLE_3D",
  MENU_TOGGLE: "MENU_TOGGLE",
} as const;

export type AnalyticsEventType =
  (typeof AnalyticsEventType)[keyof typeof AnalyticsEventType];

type QueuedAnalyticsEvent = {
  eventType: AnalyticsEventType;
  target?: string;
  path?: string;
  referrer?: string;
  lang?: string;
  sessionId?: string;
};

const SESSION_KEY = "rikkriuk_analytics_sid";
const FLUSH_INTERVAL_MS = 8000;
const MAX_BATCH_SIZE = 15;
const DEDUPE_WINDOW_MS = 1000;
const PRIVATE_PATH_PREFIXES = ["/letters"];

const queue: QueuedAnalyticsEvent[] = [];
const lastSentMap = new Map<string, number>();
let flushTimer: number | null = null;
let installed = false;

function isPrivatePath(pathname: string): boolean {
  const normalized = pathname.trim().toLowerCase();
  return PRIVATE_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`),
  );
}

function getSessionId(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return undefined;
  }
}

function getActiveLang(): string | undefined {
  if (typeof document === "undefined") return undefined;
  return document.documentElement.lang?.slice(0, 10) || undefined;
}

function getEventsEndpoint(): string {
  const base = resolveApiBase();
  return base ? `${base}/v1/telemetry/events` : "/v1/telemetry/events";
}

function clearFlushTimer() {
  if (flushTimer !== null && typeof window !== "undefined") {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
}

export function flushAnalyticsQueue(useBeacon = false): void {
  if (typeof window === "undefined" || queue.length === 0) return;

  clearFlushTimer();
  const batch = queue.splice(0, 20);
  const url = getEventsEndpoint();
  const payload = JSON.stringify({ events: batch });

  if (
    useBeacon &&
    typeof navigator !== "undefined" &&
    typeof navigator.sendBeacon === "function"
  ) {
    try {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon(url, blob)) return;
    } catch {
      // Fallback to keepalive fetch below
    }
  }

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {
    // Analytics is strictly best-effort and never blocks UX
  });
}

function scheduleFlush() {
  if (flushTimer !== null || typeof window === "undefined") return;
  flushTimer = window.setTimeout(() => {
    flushAnalyticsQueue(false);
  }, FLUSH_INTERVAL_MS);
}

export function trackAnalyticsEvent(
  eventType: AnalyticsEventType,
  target?: string,
  extra: { path?: string; referrer?: string; lang?: string } = {},
): void {
  if (typeof window === "undefined") return;

  const currentPath = extra.path || window.location.pathname || "/";
  if (isPrivatePath(window.location.pathname) || isPrivatePath(currentPath)) {
    return;
  }

  const normalizedTarget = target?.trim().replace(/\s+/g, " ").slice(0, 120);
  const dedupeKey = `${eventType}|${normalizedTarget || ""}|${currentPath}`;
  const now = Date.now();
  const prev = lastSentMap.get(dedupeKey);
  if (prev && now - prev < DEDUPE_WINDOW_MS) {
    return;
  }
  lastSentMap.set(dedupeKey, now);

  if (lastSentMap.size > 100) {
    for (const [k, ts] of lastSentMap) {
      if (now - ts > DEDUPE_WINDOW_MS * 4) lastSentMap.delete(k);
    }
  }

  queue.push({
    eventType,
    target: normalizedTarget || undefined,
    path: currentPath.slice(0, 200),
    referrer: extra.referrer ? extra.referrer.slice(0, 300) : undefined,
    lang: (extra.lang || getActiveLang())?.slice(0, 10),
    sessionId: getSessionId(),
  });

  if (queue.length >= MAX_BATCH_SIZE) {
    flushAnalyticsQueue(false);
  } else {
    scheduleFlush();
  }
}

function inferClickEvent(el: HTMLElement): {
  eventType: AnalyticsEventType;
  target: string;
} | null {
  const explicit = el.getAttribute("data-analytics");
  if (explicit) {
    return {
      eventType: (el.getAttribute("data-analytics-type") as AnalyticsEventType) || AnalyticsEventType.CLICK,
      target: explicit,
    };
  }

  const rawLabel = (
    el.getAttribute("aria-label") ||
    el.getAttribute("title") ||
    el.textContent ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  const lower = rawLabel.toLowerCase();

  if (lower.includes("theme") || lower.includes("tema") || lower.includes("dark") || lower.includes("light")) {
    return { eventType: AnalyticsEventType.THEME_TOGGLE, target: rawLabel || "Theme" };
  }
  if (lower.includes("sound") || lower.includes("suara") || lower.includes("audio")) {
    return { eventType: AnalyticsEventType.SOUND_TOGGLE, target: rawLabel || "Sound" };
  }
  if (lower.includes("language") || lower.includes("bahasa") || lower === "id" || lower === "en") {
    return { eventType: AnalyticsEventType.LANG_TOGGLE, target: rawLabel || "Language" };
  }
  if (lower.includes("3d") || lower.includes("karakter") || lower.includes("character")) {
    return { eventType: AnalyticsEventType.TOGGLE_3D, target: rawLabel || "3D Toggle" };
  }
  if (lower.includes("menu") || lower.includes("navigasi")) {
    return { eventType: AnalyticsEventType.MENU_TOGGLE, target: rawLabel || "Menu" };
  }

  const anchor = el.closest<HTMLAnchorElement>("a[href]");
  if (anchor) {
    const href = anchor.getAttribute("href") || "";
    if (!href || href.toLowerCase().includes("/letters")) {
      return null;
    }
    if (href.startsWith("#")) {
      return {
        eventType: AnalyticsEventType.NAV_CLICK,
        target: rawLabel || href,
      };
    }
    if (/github|linkedin|instagram|mailto:|tel:|wa\.me/i.test(href)) {
      return {
        eventType: AnalyticsEventType.SOCIAL_CLICK,
        target: rawLabel || href.replace(/^mailto:/, "Email ").slice(0, 60),
      };
    }
    if (anchor.closest("#projects")) {
      return {
        eventType: AnalyticsEventType.PROJECT_CLICK,
        target: rawLabel || href.slice(0, 80),
      };
    }
    return {
      eventType: AnalyticsEventType.CLICK,
      target: rawLabel || href.slice(0, 80),
    };
  }

  if (!rawLabel || rawLabel.length < 2) return null;
  if (el.closest("#projects")) {
    return { eventType: AnalyticsEventType.PROJECT_CLICK, target: rawLabel };
  }

  return { eventType: AnalyticsEventType.CLICK, target: rawLabel };
}

export function installAnalyticsAutoTracker(): () => void {
  if (typeof window === "undefined" || installed) return () => {};
  installed = true;

  const onClick = (event: MouseEvent) => {
    if (isPrivatePath(window.location.pathname)) return;
    const rawTarget = event.target as HTMLElement | null;
    if (!rawTarget) return;

    const clickable = rawTarget.closest<HTMLElement>(
      "a[href], button, [role='button'], [data-analytics]",
    );
    if (!clickable) return;
    if (clickable.getAttribute("data-analytics-ignore") === "true") return;

    const inferred = inferClickEvent(clickable);
    if (!inferred) return;

    trackAnalyticsEvent(inferred.eventType, inferred.target);
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      flushAnalyticsQueue(true);
    }
  };

  const onPageHide = () => {
    flushAnalyticsQueue(true);
  };

  document.addEventListener("click", onClick, { capture: true, passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", onPageHide);

  return () => {
    installed = false;
    clearFlushTimer();
    document.removeEventListener("click", onClick, { capture: true });
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", onPageHide);
  };
}
