import { useEffect, type ReactNode } from "react";
import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  Link,
} from "react-router";
import type { Route } from "./+types/root";
import stylesheetUrl from "./index.css?url";
import { hydrateLocalePreference, useLang } from "./lang";
import { hydrateThemePreference, useTheme } from "./theme";
import {
  hydrateSoundPreference,
  installActionSoundEffects,
} from "./helpers/soundFx";
import { installAnalyticsAutoTracker } from "./helpers/analytics";
import AppToastViewport from "./components/AppToastViewport";

const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Caveat:wght@500;600&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Fraunces:ital,wght@0,400;0,500;1,400;1,500&family=Karla:wght@400;500&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;1,6..72,400&display=swap";

const THEME_INIT_SCRIPT = `
  try {
    var t = localStorage.getItem("portfolio_theme_v1");
    if (t === "dark" || t === "light") {
      document.documentElement.dataset.theme = t;
    } else {
      var h = new Date().getHours();
      document.documentElement.dataset.theme = h >= 6 && h < 18 ? "light" : "dark";
    }
  } catch (e) {
    var h2 = new Date().getHours();
    document.documentElement.dataset.theme = h2 >= 6 && h2 < 18 ? "light" : "dark";
  }
`;

export const links: Route.LinksFunction = () => [
  { rel: "stylesheet", href: stylesheetUrl },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  { rel: "stylesheet", href: GOOGLE_FONTS_URL },
  { rel: "icon", href: "/favicon.ico", sizes: "any" },
  {
    rel: "icon",
    type: "image/png",
    sizes: "32x32",
    href: "/favicon-32x32.png",
  },
  {
    rel: "icon",
    type: "image/png",
    sizes: "16x16",
    href: "/favicon-16x16.png",
  },
  {
    rel: "apple-touch-icon",
    sizes: "180x180",
    href: "/apple-touch-icon.png",
  },
  { rel: "manifest", href: "/site.webmanifest" },
];

export function Layout({ children }: { children: ReactNode }) {
  const { locale } = useLang();

  return (
    <html lang={locale} className="scroll-smooth" suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="color-scheme" content="light dark" />
        <meta
          name="theme-color"
          content="#FAF7F2"
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content="#1F222A"
          media="(prefers-color-scheme: dark)"
        />
        <meta name="msapplication-TileColor" content="#18181B" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta
          name="apple-mobile-web-app-status-bar-style"
          content="black-translucent"
        />
        <meta name="apple-mobile-web-app-title" content="RIKKRIUK.DEV" />
        <Meta />
        <Links />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useTheme();

  useEffect(() => {
    hydrateThemePreference();
    hydrateLocalePreference();
    hydrateSoundPreference();
    const cleanupSound = installActionSoundEffects();
    const cleanupAnalytics = installAnalyticsAutoTracker();
    return () => {
      cleanupSound();
      cleanupAnalytics();
    };
  }, []);

  return (
    <>
      <Outlet />
      <AppToastViewport />
    </>
  );
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let heading = "Terjadi Kesalahan";
  let details = "Halaman tidak dapat dimuat saat ini.";
  let badge = "ERROR";

  if (isRouteErrorResponse(error)) {
    badge = `HTTP ${error.status}`;
    heading =
      error.status === 404
        ? "Halaman Tidak Ditemukan"
        : error.statusText || heading;
    details =
      error.status === 404
        ? "Rute yang Anda buka tidak tersedia."
        : details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2]">
      <div className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-4 max-w-md w-full">
        <div className="inline-block font-mono-brutal text-xs font-extrabold px-2.5 py-1 bg-red-200 text-[#18181B] border-2 border-primary">
          {badge}
        </div>
        <h1 className="font-extrabold text-xl">{heading}</h1>
        <p className="text-xs font-mono-brutal opacity-75">{details}</p>
        <div className="pt-1">
          <Link
            to="/"
            className="inline-block font-mono-brutal text-xs font-extrabold px-4 py-2 bg-tertiary text-[#18181B] border-[3px] border-primary shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            KEMBALI KE BERANDA
          </Link>
        </div>
      </div>
    </div>
  );
}
