import { useCallback, useSyncExternalStore } from "react";
import { en } from "./en";
import { id } from "./id";
import type { LangKey, Locale, TranslationDict } from "./types";

const STORAGE_KEY = "portfolio_locale_v2";

const BASE_DICTIONARIES: Record<Locale, TranslationDict> = {
  en,
  id,
};

let DICTIONARIES: Record<Locale, TranslationDict> = {
  en,
  id,
};

let dictVersion = 0;
let currentLocale: Locale = "id";
const listeners = new Set<() => void>();

const INDONESIAN_TIMEZONES = new Set([
  "Asia/Jakarta",
  "Asia/Pontianak",
  "Asia/Makassar",
  "Asia/Jayapura",
]);

export function detectDefaultLocale(): Locale {
  if (typeof window === "undefined") return "id";

  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && INDONESIAN_TIMEZONES.has(tz)) {
      return "id";
    }
  } catch {
    // Ignore timezone resolution errors
  }

  try {
    const navLangs = [
      ...(navigator.languages ?? []),
      navigator.language ?? "",
    ].map((l) => l.trim().toLowerCase());
    if (navLangs.some((l) => l.startsWith("id") || l.startsWith("in"))) {
      return "id";
    }
  } catch {
    // Ignore navigator access errors
  }

  return "en";
}

export function hydrateLocalePreference(): void {
  if (typeof window === "undefined") return;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const resolved: Locale =
      saved === "id" || saved === "en" ? saved : detectDefaultLocale();
    if (resolved !== currentLocale) {
      currentLocale = resolved;
      notify();
    }
  } catch {
    const fallback = detectDefaultLocale();
    if (fallback !== currentLocale) {
      currentLocale = fallback;
      notify();
    }
  }
}

function notify() {
  listeners.forEach((cb) => cb());
}

function getSnapshot(): string {
  return `${currentLocale}:${dictVersion}`;
}

function getServerSnapshot(): string {
  return "id:0";
}

export function applyCmsDictionaryPatch(
  profile: {
    pdfUrl?: string | null;
    hero?: { id?: Record<string, unknown>; en?: Record<string, unknown> };
    resume?: { id?: Record<string, unknown>; en?: Record<string, unknown> };
    sections?: { id?: Record<string, string>; en?: Record<string, string> };
    languages?: Array<{ labelId?: string; labelEn?: string }>;
  },
  options?: { silent?: boolean },
): void {
  const buildLocaleDict = (loc: Locale): TranslationDict => {
    const base = BASE_DICTIONARIES[loc];
    const heroPatch = profile.hero?.[loc] as Record<string, unknown> | undefined;
    const resumePatch = profile.resume?.[loc] as Record<string, unknown> | undefined;
    const secPatch = profile.sections?.[loc];
    const localePdfUrl =
      typeof resumePatch?.pdfUrl === "string" ? resumePatch.pdfUrl.trim() : "";
    const globalPdfUrl =
      typeof profile.pdfUrl === "string" ? profile.pdfUrl.trim() : "";

    return {
      ...base,
      footer: {
        ...base.footer,
        roleLine: secPatch?.footerRoleLine ?? base.footer.roleLine,
        copyright: secPatch?.footerCopyright ?? base.footer.copyright,
      },
      resume: {
        ...base.resume,
        ...(resumePatch ?? {}),
        pdfUrl: localePdfUrl || globalPdfUrl || base.resume.pdfUrl,
      } as TranslationDict["resume"],
      hero: {
        ...base.hero,
        ...(heroPatch ?? {}),
      } as TranslationDict["hero"],
      stack: {
        ...base.stack,
        eyebrow: secPatch?.stackEyebrow ?? base.stack.eyebrow,
        title: secPatch?.stackTitle ?? base.stack.title,
        subtitle: secPatch?.stackSubtitle ?? base.stack.subtitle,
        techHeading: secPatch?.stackTechHeading ?? base.stack.techHeading,
        toolsHeading: secPatch?.stackToolsHeading ?? base.stack.toolsHeading,
        softHeading: secPatch?.stackSoftHeading ?? base.stack.softHeading,
        languagesHeading: secPatch?.stackLanguagesHeading ?? base.stack.languagesHeading,
      },
      education: {
        ...base.education,
        eduEyebrow: secPatch?.eduEyebrow ?? base.education.eduEyebrow,
        eduTitle: secPatch?.eduTitle ?? base.education.eduTitle,
        bootcampEyebrow: secPatch?.bootcampEyebrow ?? base.education.bootcampEyebrow,
        bootcampTitle: secPatch?.bootcampTitle ?? base.education.bootcampTitle,
        clickHint: secPatch?.eduClickHint ?? base.education.clickHint,
      },
      projects: {
        ...base.projects,
        eyebrow: secPatch?.projectsEyebrow ?? base.projects.eyebrow,
        title: secPatch?.projectsTitle ?? base.projects.title,
      },
      work: {
        ...base.work,
        eyebrow: secPatch?.workEyebrow ?? base.work.eyebrow,
        title: secPatch?.workTitle ?? base.work.title,
        subtitle: secPatch?.workSubtitle ?? base.work.subtitle,
      },
      certificates: {
        ...base.certificates,
        eyebrow: secPatch?.certEyebrow ?? base.certificates.eyebrow,
        title: secPatch?.certTitle ?? base.certificates.title,
        subtitle: secPatch?.certSubtitle ?? base.certificates.subtitle,
      },
      contact: {
        ...base.contact,
        eyebrow: secPatch?.contactEyebrow ?? base.contact.eyebrow,
        headingLine1: secPatch?.contactHeading1 ?? base.contact.headingLine1,
        headingLine2: secPatch?.contactHeading2 ?? base.contact.headingLine2,
        headingLine3: secPatch?.contactHeading3 ?? base.contact.headingLine3,
        descBeforeEmail: secPatch?.contactDescBefore ?? base.contact.descBeforeEmail,
        descAfterEmail: secPatch?.contactDescAfter ?? base.contact.descAfterEmail,
      },
    };
  };

  DICTIONARIES = {
    en: buildLocaleDict("en"),
    id: buildLocaleDict("id"),
  };
  if (!options?.silent) {
    dictVersion += 1;
    notify();
  }
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLocale(): Locale {
  return currentLocale;
}

export function setLocale(next: Locale): void {
  if (next === currentLocale) return;
  currentLocale = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }
  notify();
}

export function toggleLocale(): void {
  setLocale(currentLocale === "en" ? "id" : "en");
}

export function getLangDict(locale: Locale = currentLocale): TranslationDict {
  return DICTIONARIES[locale];
}

function resolvePath(dict: TranslationDict, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object" && part in acc) {
      return (acc as Record<string, unknown>)[part];
    }
    return undefined;
  }, dict);
}

/**
 * Resolve a translation string for the active language (or explicit locale),
 * optionally interpolating `{token}` placeholders.
 */
export function lang(
  key: LangKey,
  params?: Record<string, string | number>,
  locale: Locale = currentLocale
): string {
  const raw =
    resolvePath(DICTIONARIES[locale], key) ??
    resolvePath(DICTIONARIES.en, key) ??
    key;
  const text = typeof raw === "string" ? raw : key;
  if (!params) return text;
  return Object.entries(params).reduce(
    (acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v)),
    text
  );
}

export function useLang() {
  useSyncExternalStore(subscribeLocale, getSnapshot, getServerSnapshot);
  const locale = currentLocale;
  const dict = DICTIONARIES[locale];
  const translate = useCallback(
    (key: LangKey, params?: Record<string, string | number>) =>
      lang(key, params, locale),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, dict]
  );

  return {
    locale,
    dict,
    lang: translate,
    setLocale,
    toggleLocale,
  };
}

export type { LangKey, Locale, TranslationDict } from "./types";
