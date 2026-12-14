import { Suspense, lazy, useEffect, useState } from "react";
import { X, Mail, Phone, MapPin } from "lucide-react";
import AppNavbar from "./layouts/AppNavbar";
import HomePage from "./screens/home";
import AppFooter from "./layouts/AppFooter";
import AppButton from "./components/AppButton";
import Badge from "./components/Badge";
import ScrollToTopButton from "./components/ScrollToTopButton";
import { useLang } from "./lang";
import { useTheme } from "./theme";
import { usePortfolioContent } from "./content/PortfolioContentContext";

const Character = lazy(() => import("./components/Character"));

const App = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isResumeOpen, setIsResumeOpen] = useState(false);
  const [is3DEnabled, setIs3DEnabled] = useState(true);
  const { locale, lang } = useLang();
  const { cms, loading, error, reload } = usePortfolioContent();
  useTheme();

  useEffect(() => {
    document.title = lang("title");
    document.documentElement.lang = locale;
  }, [locale, lang]);

  useEffect(() => {
    if (!isResumeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsResumeOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isResumeOpen]);

  if (!cms && loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2]">
        <div className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-3 max-w-md w-full">
          <div className="inline-block font-mono-brutal text-xs font-extrabold px-2.5 py-1 bg-tertiary text-[#18181B] border-2 border-primary">
            CMS // LIVE SYNC
          </div>
          <div className="font-extrabold text-xl">
            {locale === "id" ? "Memuat konten portofolio..." : "Loading portfolio content..."}
          </div>
        </div>
      </div>
    );
  }

  if (!cms && error) {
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
            onClick={reload}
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

      {/* Brutalist Resume Summary Modal */}
      {isResumeOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-primary/80 flex items-center justify-center p-4"
          onClick={() => setIsResumeOpen(false)}
        >
          <div
            className="bg-[#FAF7F2] dark:bg-[#252832] text-primary dark:text-[#EDEAE2] border-4 border-primary shadow-[12px_12px_0_0_#B2F2BB] max-w-2xl w-full p-6 md:p-8 space-y-5 max-h-[88vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b-4 border-primary dark:border-[#3F4556] pb-4">
              <div>
                <Badge label={lang("resume.badge")} color="bg-tertiary dark:bg-[#DFBE4C] text-[#18181B]" size={11} />
                <h2 className="font-extrabold text-3xl mt-2">
                  {cms?.profile?.general?.fullName || ""}
                </h2>
                <div className="flex flex-wrap gap-3 text-xs font-mono-brutal font-bold text-primary/80 dark:text-[#EDEAE2]/80 mt-2">
                  {lang("resume.location") && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={13} /> {lang("resume.location")}
                    </span>
                  )}
                  {cms?.profile?.general?.email && (
                    <span className="inline-flex items-center gap-1">
                      <Mail size={13} /> {cms.profile.general.email}
                    </span>
                  )}
                  {cms?.profile?.general?.phone && (
                    <span className="inline-flex items-center gap-1">
                      <Phone size={13} /> {cms.profile.general.phone}
                    </span>
                  )}
                </div>
              </div>
              <AppButton
                label={<X size={20} strokeWidth={3} />}
                type="tertiary"
                onClick={() => setIsResumeOpen(false)}
                className="p-2!"
              />
            </div>

            <p className="text-sm md:text-base font-medium leading-relaxed">
              {lang("resume.summary")}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-[#2A2E39] border-[3px] border-primary p-4 space-y-1.5">
                <div className="font-mono-brutal text-xs font-extrabold text-secondary-dark dark:text-[#A5B4FC]">
                  {lang("resume.experienceHeading")}
                </div>
                <div className="font-bold text-sm">
                  {(cms?.profile?.resume?.[locale]?.companyName as string) || ""}
                </div>
                <div className="text-xs font-mono-brutal">{lang("resume.roleFulltime")}</div>
                <div className="text-xs font-mono-brutal text-primary/70 dark:text-[#EDEAE2]/70">{lang("resume.roleIntern")}</div>
              </div>

              <div className="bg-white dark:bg-[#2A2E39] border-[3px] border-primary p-4 space-y-1.5">
                <div className="font-mono-brutal text-xs font-extrabold text-secondary-dark dark:text-[#A5B4FC]">
                  {lang("resume.highlightHeading")}
                </div>
                <div className="font-bold text-sm">{lang("resume.highlightTitle")}</div>
                <div className="text-xs text-primary/80 dark:text-[#EDEAE2]/80">
                  {lang("resume.highlightDesc")}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <AppButton
                label={lang("resume.contactCta")}
                type="secondary"
                link="#contact"
                onClick={() => setIsResumeOpen(false)}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default App;
