import { Suspense, lazy, useState, useSyncExternalStore } from "react";
import { Link, data } from "react-router";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import type { Route } from "./+types/not-found";
import { useLang } from "../lang";
import { useTheme } from "../theme";

const Character = lazy(() => import("../components/Character"));
const emptySubscribe = () => () => {};

export function loader() {
  return data(null, { status: 404 });
}

export const meta: Route.MetaFunction = () => [
  { title: "404 — Halaman Tidak Ditemukan | RIKKRIUK.DEV" },
  { name: "robots", content: "noindex, nofollow" },
];

export default function NotFoundRoute() {
  const { locale } = useLang();
  const { theme, toggleTheme } = useTheme();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [is3DEnabled, setIs3DEnabled] = useState(true);
  const isEn = locale === "en";

  return (
    <>
      {isHydrated && (
        <Suspense fallback={null}>
          <Character
            enabled={is3DEnabled}
            bannerText="404"
            bannerTone="alert"
            staticSit
          />
        </Suspense>
      )}

      <div className="min-h-screen flex flex-col justify-between px-4 py-6 bg-[#FAF7F2] dark:bg-[#1F222A] bg-grid-dots text-primary dark:text-[#EDEAE2]">
        {/* Top Neo-Brutalist Bar */}
        <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-mono-brutal text-xs font-extrabold px-3 py-2 border-[3px] border-primary bg-[#F3EFE6] dark:bg-[#2E3340] shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            {isEn ? "HOME" : "BERANDA"}
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIs3DEnabled((prev) => !prev)}
              data-sound="toggle"
              aria-label={
                is3DEnabled
                  ? isEn
                    ? "Disable 3D character"
                    : "Nonaktifkan karakter 3D"
                  : isEn
                    ? "Enable 3D character"
                    : "Aktifkan karakter 3D"
              }
              className={`inline-flex items-center justify-center px-3 h-10 border-[3px] border-primary font-mono-brutal text-xs font-extrabold shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer ${
                is3DEnabled
                  ? "bg-[#B2F2BB] text-[#18181B]"
                  : "bg-[#F3EFE6] dark:bg-[#2E3340] text-primary dark:text-[#EDEAE2]"
              }`}
            >
              {is3DEnabled ? "3D" : "3D OFF"}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              data-sound="toggle"
              aria-label={
                theme === "dark"
                  ? isEn
                    ? "Switch to light mode"
                    : "Aktifkan mode terang"
                  : isEn
                    ? "Switch to dark mode"
                    : "Aktifkan mode gelap"
              }
              className="inline-flex items-center justify-center w-10 h-10 border-[3px] border-primary bg-[#F3EFE6] dark:bg-[#2E3340] shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-[#FFE066]" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Center 404 Card */}
        <main className="my-auto py-8 flex justify-center">
          <div
            data-platform="not-found-card"
            className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[10px_10px_0_0_#18181B] px-8 py-7 text-center space-y-4 max-w-md w-full"
          >
            <div>
              <span
                data-platform="inner-pill"
                data-inner="true"
                className="inline-block font-mono-brutal text-xs font-extrabold px-2.5 py-1 bg-[#FFA8A8] text-[#18181B] border-2 border-primary"
              >
                HTTP 404
              </span>
            </div>

            <div>
              <h1
                data-platform="inner-text"
                data-inner="true"
                data-text-contour="true"
                className="font-extrabold text-2xl inline-block"
              >
                {isEn ? "Page Not Found" : "Halaman Tidak Ditemukan"}
              </h1>
            </div>

            <p className="text-xs font-mono-brutal opacity-75">
              {isEn
                ? "The page you are looking for is not available."
                : "Rute yang Anda buka tidak tersedia."}
            </p>

            <div data-platform="inner-btn" data-inner="true" className="pt-2">
              <Link
                to="/"
                className="inline-block font-mono-brutal text-xs font-extrabold px-5 py-2.5 bg-tertiary text-[#18181B] border-[3px] border-primary shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all"
              >
                {isEn ? "BACK TO HOME" : "KEMBALI KE BERANDA"}
              </Link>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer
          data-platform="footer"
          className="max-w-3xl w-full mx-auto text-center py-1"
        >
          <p className="font-mono-brutal text-[11px] font-bold opacity-60">
            RIKKRIUK.DEV
          </p>
        </footer>
      </div>
    </>
  );
}
