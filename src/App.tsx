import { Suspense, lazy, useEffect, useState } from "react";
import AppNavbar from "./layouts/AppNavbar";
import HomePage from "./screens/home";
import AppFooter from "./layouts/AppFooter";
import AppButton from "./components/AppButton";
import LoadingScreen from "./components/LoadingScreen";
import ResumeModal from "./components/ResumeModal";
import ScrollToTopButton from "./components/ScrollToTopButton";
import { useLang } from "./lang";
import { useTheme } from "./theme";
import { usePortfolioContent } from "./content/PortfolioContentContext";

const Character = lazy(() => import("./components/Character"));

const App = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [is3DEnabled, setIs3DEnabled] = useState(true);
  const [loaderCycle, setLoaderCycle] = useState(0);
  const [visibleDots, setVisibleDots] = useState(1);
  const [introElapsed, setIntroElapsed] = useState(false);
  const [loaderDismissed, setLoaderDismissed] = useState(false);
  const { locale, lang } = useLang();
  const { cms, loading, error, reload } = usePortfolioContent();
  useTheme();

  useEffect(() => {
    document.title = lang("title");
    document.documentElement.lang = locale;
  }, [locale, lang]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      const doneTimer = window.setTimeout(() => {
        setVisibleDots(4);
        setIntroElapsed(true);
      }, 0);
      return () => window.clearTimeout(doneTimer);
    }

    const t1 = window.setTimeout(() => setVisibleDots(2), 240);
    const t2 = window.setTimeout(() => setVisibleDots(3), 480);
    const t3 = window.setTimeout(() => setVisibleDots(4), 720);
    const tIntro = window.setTimeout(() => setIntroElapsed(true), 1550);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(tIntro);
    };
  }, [loaderCycle]);

  const hasFatalError = Boolean(!cms && error && !loading);
  const siteReady = Boolean(cms && introElapsed && !hasFatalError);
  const showLoader = !loaderDismissed && !hasFatalError;
  const isLoaderExiting = siteReady && showLoader;

  useEffect(() => {
    if (!isLoaderExiting) return;
    const hideTimer = window.setTimeout(() => {
      setLoaderDismissed(true);
    }, 430);
    return () => window.clearTimeout(hideTimer);
  }, [isLoaderExiting]);

  useEffect(() => {
    if (!isResumeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsResumeOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isResumeOpen]);

  const handleRetry = () => {
    setVisibleDots(1);
    setIntroElapsed(false);
    setLoaderDismissed(false);
    setLoaderCycle((c) => c + 1);
    reload();
  };

  if (hasFatalError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2]">
        <div className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-4 max-w-md w-full">
          <div className="inline-block font-mono-brutal text-xs font-extrabold px-2.5 py-1 bg-red-200 text-[#18181B] border-2 border-primary">
            API ERROR
          </div>
          <div className="font-extrabold text-xl">
            {locale === "id" ? "Gagal terhubung ke CMS API" : "Unable to load portfolio from CMS API"}
          </div>
          <p className="text-xs font-mono-brutal opacity-75">{error}</p>
          <AppButton
            label={locale === "id" ? "COBA LAGI" : "RETRY"}
            type="secondary"
            onClick={handleRetry}
          />
        </div>
      </div>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <Character enabled={is3DEnabled} />
      </Suspense>

      {showLoader && (
        <LoadingScreen
          locale={locale}
          isExiting={isLoaderExiting}
          visibleCount={visibleDots}
        />
      )}

      {siteReady && (
        <>
          <AppNavbar
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
            onOpenResume={() => setIsResumeOpen(true)}
            is3DEnabled={is3DEnabled}
            onToggle3D={() => setIs3DEnabled((prev) => !prev)}
          />

          <main
            className={`
              overflow-hidden px-4 lg:px-24 xl:px-40 space-y-28 md:space-y-36 pb-12 transition-all duration-300
              ${isSidebarOpen ? "blur-sm pointer-events-none" : ""}
            `}
          >
            <HomePage onOpenResume={() => setIsResumeOpen(true)} />
          </main>

          <AppFooter />

          <ScrollToTopButton hidden={isSidebarOpen || isResumeOpen} />
        </>
      )}

      {/* Brutalist Resume Preview Modal */}
      {isResumeOpen && (
        <ResumeModal onClose={() => setIsResumeOpen(false)} />
      )}
    </>
  );
};

export default App;
