import { useEffect, useState } from "react";
import AppButton from "../components/AppButton";
import AppSiderBar from "./AppSiderBar";
import { Bot, Languages, Menu, Moon, Sun, FileText } from "lucide-react";
import { useLang } from "../lang";
import { useTheme } from "../theme";
import { usePortfolioContent } from "../content/PortfolioContentContext";

type AppNavbarProps = {
  isSidebarOpen: boolean;
  setIsSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenResume: () => void;
  is3DEnabled: boolean;
  onToggle3D: () => void;
};

const AppNavbar = ({
  isSidebarOpen,
  setIsSidebarOpen,
  onOpenResume,
  is3DEnabled,
  onToggle3D,
}: AppNavbarProps) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const { locale, lang, toggleLocale } = useLang();
  const { isDark, toggleTheme } = useTheme();
  const { cms } = usePortfolioContent();

  const rawBrand = cms?.profile?.general?.brandName || "RIKKRIUK.DEV";
  const dotIdx = rawBrand.indexOf(".");
  const brandPrefix = dotIdx >= 0 ? rawBrand.slice(0, dotIdx) : rawBrand;
  const brandSuffix = dotIdx >= 0 ? rawBrand.slice(dotIdx) : "";
  const versionBadge = cms?.profile?.general?.versionBadge || "v2.0";

  const navItems = [
    { name: lang("nav.stack"), href: "#stack" },
    { name: lang("nav.projects"), href: "#projects" },
    { name: lang("nav.experience"), href: "#experience" },
    { name: lang("nav.certificates"), href: "#insights" },
    { name: lang("nav.contact"), href: "#contact" },
  ];

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      setScrollProgress(total > 0 ? (window.scrollY / total) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleSidebarToggle = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  const langBadgeLabel = locale.toUpperCase();
  const themeAriaLabel = isDark ? lang("nav.themeToLight") : lang("nav.themeToDark");

  return (
    <>
      <header className="sticky top-0 z-[48] bg-[#FAF7F2]/95 dark:bg-[#1F222A]/95 text-primary dark:text-[#EDEAE2] backdrop-blur-xs border-b-4 border-primary transition-colors">
        <div className="flex justify-between items-center gap-1.5 lg:gap-2 xl:gap-3 h-18 px-4 min-[920px]:px-5 lg:px-8 xl:px-14 2xl:px-28">
          <a href="#top" className="flex items-center gap-1.5 sm:gap-2 group min-w-0 shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 lg:w-9 lg:h-9 p-1 shrink-0 bg-[#18181B] border-[3px] border-primary dark:border-[#EDEAE2]/80 shadow-[3px_3px_0_0_#FFE066] dark:shadow-[3px_3px_0_0_#DFBE4C] group-hover:shadow-[3px_3px_0_0_#4F46E5] group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 transition-all">
              <img
                src="/rikkriuk-logo.png"
                alt=""
                aria-hidden="true"
                className="w-full h-full object-contain"
              />
            </span>
            <span className="font-extrabold text-sm min-[390px]:text-base sm:text-lg xl:text-xl 2xl:text-2xl tracking-tight text-primary dark:text-[#EDEAE2]">
              {brandPrefix}
              {brandSuffix && (
                <span className="text-secondary-dark dark:text-[#A5B4FC]">{brandSuffix}</span>
              )}
            </span>
            <span className="hidden 2xl:inline-block font-mono-brutal text-[10px] font-bold px-2 py-0.5 border-2 border-primary bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC]">
              {versionBadge}
            </span>
          </a>

          <nav className="hidden min-[920px]:flex gap-0.5 lg:gap-1.5 xl:gap-3 2xl:gap-5 items-center">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="font-mono-brutal font-bold text-[10.5px] lg:text-[11px] xl:text-xs tracking-wider px-1 lg:px-1.5 xl:px-2 py-1 border-2 border-transparent text-primary dark:text-[#EDEAE2] hover:border-primary hover:bg-tertiary dark:hover:bg-[#DFBE4C] hover:text-[#18181B] dark:hover:text-[#18181B] whitespace-nowrap transition-all"
              >
                {item.name}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-1 min-[920px]:hidden">
            <AppButton
              label={
                <span aria-label={themeAriaLabel} className="flex items-center">
                  {isDark ? <Sun size={15} strokeWidth={2.5} /> : <Moon size={15} strokeWidth={2.5} />}
                </span>
              }
              sound="toggle"
              className="p-2! bg-[#E9D8FD]! text-[#18181B]! dark:bg-[#2E2A40]! dark:text-[#FDE68A]!"
              onClick={(e) => toggleTheme(e)}
            />
            <AppButton
              label={
                <span
                  aria-label={lang("nav.langToggleAria")}
                  className="flex items-center gap-1 text-[11px]"
                >
                  <Languages size={14} />
                  {langBadgeLabel}
                </span>
              }
              sound="toggle"
              className="py-2! px-2! bg-[#A5D8FF]! text-[#18181B]! dark:bg-[#233242]! dark:text-[#93C5FD]!"
              onClick={toggleLocale}
            />
            <AppButton
              label={
                <span className="flex items-center gap-1 text-[11px]">
                  <Bot size={15} />
                  {is3DEnabled ? lang("nav.mode3dShortOn") : lang("nav.mode3dShortOff")}
                </span>
              }
              type={is3DEnabled ? "tertiary" : "primary"}
              sound="toggle"
              className={`py-2! px-2! ${is3DEnabled ? "bg-[#B2F2BB]! text-[#18181B]! dark:bg-[#21352A]! dark:text-[#86EFAC]!" : "bg-white! dark:bg-[#2A2E39]! dark:text-[#EDEAE2]!"}`}
              onClick={onToggle3D}
            />
            <AppButton
              label={<Menu size={19} />}
              type="tertiary"
              sound="toggle"
              className="py-2! px-2.5!"
              onClick={handleSidebarToggle}
            />
          </div>

          <div className="hidden min-[920px]:flex gap-1 lg:gap-1.5 xl:gap-2 shrink-0">
            <AppButton
              label={
                <span aria-label={themeAriaLabel} className="flex items-center">
                  {isDark ? <Sun size={15} strokeWidth={2.5} /> : <Moon size={15} strokeWidth={2.5} />}
                </span>
              }
              sound="toggle"
              className="px-2! xl:px-2.5! py-1.5! xl:py-2! bg-[#E9D8FD]! text-[#18181B]! dark:bg-[#2E2A40]! dark:text-[#FDE68A]!"
              onClick={(e) => toggleTheme(e)}
            />

            <AppButton
              label={
                <span
                  aria-label={lang("nav.langToggleAria")}
                  className="flex items-center gap-1 text-[11px] xl:text-sm"
                >
                  <Languages size={14} strokeWidth={2.5} />
                  {langBadgeLabel}
                </span>
              }
              sound="toggle"
              className="bg-[#A5D8FF]! text-[#18181B]! dark:bg-[#233242]! dark:text-[#93C5FD]! px-2! xl:px-2.5! py-1.5! xl:py-2!"
              onClick={toggleLocale}
            />

            <AppButton
              label={
                <span className="flex items-center gap-1 xl:gap-1.5 text-[11px] xl:text-sm whitespace-nowrap">
                  <Bot size={14} strokeWidth={2.5} />
                  <span className="xl:hidden">
                    {is3DEnabled ? lang("nav.mode3dShortOn") : lang("nav.mode3dShortOff")}
                  </span>
                  <span className="hidden xl:inline">
                    {is3DEnabled ? lang("nav.mode3dOn") : lang("nav.mode3dOff")}
                  </span>
                </span>
              }
              sound="toggle"
              className={`px-2! xl:px-2.5! py-1.5! xl:py-2! ${is3DEnabled ? "bg-[#B2F2BB]! text-[#18181B]! dark:bg-[#21352A]! dark:text-[#86EFAC]!" : "bg-white! dark:bg-[#2A2E39]! dark:text-[#EDEAE2]!"}`}
              onClick={onToggle3D}
            />

            <AppButton
              label={
                <span className="flex items-center gap-1 xl:gap-1.5 text-[11px] xl:text-sm whitespace-nowrap">
                  <FileText size={13} strokeWidth={2.5} />
                  {lang("nav.resume")}
                </span>
              }
              sound="card"
              className="px-2! lg:px-2.5! xl:px-3.5! py-1.5! xl:py-2!"
              onClick={onOpenResume}
            />

            <AppButton
              label={<span className="text-[11px] xl:text-sm whitespace-nowrap">{lang("nav.hireMe")}</span>}
              type="secondary"
              link="#contact"
              className="px-2.5! xl:px-3.5! py-1.5! xl:py-2!"
            />
          </div>
        </div>

        {/* Brutalist Scroll Progress Indicator */}
        <div className="w-full h-1.5 bg-[#E6E2DF] dark:bg-[#2A2E39] border-t-2 border-primary">
          <div
            className="h-full bg-secondary transition-all duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      {/* Mobile Drawer & Backdrop placed outside <header> so backdrop-blur never traps fixed positioning */}
      {isSidebarOpen && (
        <div
          data-sound="close"
          className="fixed inset-0 z-[49] bg-primary/50 min-[920px]:hidden"
          onClick={handleSidebarToggle}
        />
      )}

      <div
        aria-hidden={!isSidebarOpen}
        data-sidebar-open={isSidebarOpen ? "true" : "false"}
        className={`fixed top-0 bottom-0 right-0 z-[51] min-[920px]:hidden transition-all duration-300 ${
          isSidebarOpen
            ? "translate-x-0 opacity-100 visible pointer-events-auto"
            : "translate-x-full opacity-0 invisible pointer-events-none"
        }`}
      >
        <AppSiderBar onClose={handleSidebarToggle} />
      </div>
    </>
  );
};

export default AppNavbar;
