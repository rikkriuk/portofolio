import AppButton from "../components/AppButton";
import { Languages, Moon, Sun, Volume2, VolumeX, X } from "lucide-react";
import Badge from "../components/Badge";
import { isLastItemOfNavItems } from "../helpers/item";
import { playActionSound, useSoundEnabled } from "../helpers/soundFx";
import { useLang } from "../lang";
import { useTheme } from "../theme";

type AppSiderBarProps = {
  onClose: () => void;
};

const AppSiderBar = ({ onClose }: AppSiderBarProps) => {
  const { locale, setLocale, lang } = useLang();
  const { theme, setTheme } = useTheme();
  const { soundEnabled, setSoundEnabled } = useSoundEnabled();

  const navItems = [
    { name: lang("nav.stack"), href: "#stack" },
    { name: lang("nav.projects"), href: "#projects" },
    { name: lang("nav.experience"), href: "#experience" },
    { name: lang("nav.certificates"), href: "#insights" },
    { name: lang("nav.contact"), href: "#contact" },
  ];

  return (
    <aside
      data-sidebar-card="true"
      className="relative z-50 bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2] border-l-4 border-primary w-[84vw] max-w-sm h-screen p-6 space-y-6 shadow-[-10px_0_0_0_#18181B] overflow-y-auto"
    >
      <div className="flex justify-between items-center">
        <h2 className="font-extrabold text-3xl tracking-tight">{lang("sidebar.menu")}</h2>

        <AppButton
          label={<X size={20} strokeWidth={3} />}
          sound="close"
          onClick={onClose}
          type="tertiary"
        />
      </div>

      {/* Theme Switcher inside Drawer */}
      <div
        data-sidebar-theme-card="true"
        className="flex items-center justify-between gap-3 p-3 bg-white dark:bg-[#2A2E39] border-[3px] border-primary shadow-[4px_4px_0_0_#18181B]"
      >
        <span className="flex items-center gap-2 font-mono-brutal text-xs font-extrabold">
          {theme === "dark" ? <Moon size={16} strokeWidth={2.5} /> : <Sun size={16} strokeWidth={2.5} />}
          {lang("sidebar.themeLabel")}
        </span>
        <div className="flex gap-1.5">
          {(
            [
              { id: "light", label: lang("sidebar.themeLight") },
              { id: "dark", label: lang("sidebar.themeDark") },
            ] as const
          ).map((opt) => {
            const active = theme === opt.id;
            return (
              <AppButton
                key={opt.id}
                label={opt.label}
                sound="toggle"
                onClick={(e) => setTheme(opt.id, e)}
                className={`py-1! px-2.5! text-[11px]! ${
                  active
                    ? "bg-[#E9D8FD]! text-[#18181B]! dark:bg-[#3A3052]! dark:text-[#FDE68A]!"
                    : "bg-white! dark:bg-[#1F222A]! dark:text-[#EDEAE2]!"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Language Switcher inside Drawer */}
      <div className="flex items-center justify-between gap-3 p-3 bg-white dark:bg-[#2A2E39] border-[3px] border-primary shadow-[4px_4px_0_0_#18181B]">
        <span className="flex items-center gap-2 font-mono-brutal text-xs font-extrabold">
          <Languages size={16} strokeWidth={2.5} />
          {lang("sidebar.languageLabel")}
        </span>
        <div className="flex gap-1.5">
          {(["id", "en"] as const).map((code) => {
            const active = locale === code;
            return (
              <AppButton
                key={code}
                label={code.toUpperCase()}
                sound="toggle"
                onClick={() => setLocale(code)}
                className={`py-1! px-2.5! text-xs! ${
                  active
                    ? "bg-[#A5D8FF]! text-[#18181B]! dark:bg-[#233548]! dark:text-[#93C5FD]!"
                    : "bg-white! dark:bg-[#1F222A]! dark:text-[#EDEAE2]!"
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Sound Effect Switcher inside Drawer */}
      <div className="flex items-center justify-between gap-3 p-3 bg-white dark:bg-[#2A2E39] border-[3px] border-primary shadow-[4px_4px_0_0_#18181B]">
        <span className="flex items-center gap-2 font-mono-brutal text-xs font-extrabold">
          {soundEnabled ? (
            <Volume2 size={16} strokeWidth={2.5} />
          ) : (
            <VolumeX size={16} strokeWidth={2.5} />
          )}
          {lang("sidebar.soundLabel")}
        </span>
        <div className="flex gap-1.5">
          <AppButton
            label={lang("sidebar.soundOn")}
            sound="toggle"
            onClick={() => {
              const wasOff = !soundEnabled;
              setSoundEnabled(true);
              if (wasOff) {
                playActionSound("toggle");
              }
            }}
            className={`py-1! px-2.5! text-[11px]! ${
              soundEnabled
                ? "bg-[#B2F2BB]! text-[#18181B]! dark:bg-[#21352A]! dark:text-[#86EFAC]!"
                : "bg-white! dark:bg-[#1F222A]! dark:text-[#EDEAE2]!"
            }`}
          />
          <AppButton
            label={lang("sidebar.soundOff")}
            sound="none"
            onClick={() => setSoundEnabled(false)}
            className={`py-1! px-2.5! text-[11px]! ${
              !soundEnabled
                ? "bg-[#FFE066]! text-[#18181B]! dark:bg-[#3A3220]! dark:text-[#FDE68A]!"
                : "bg-white! dark:bg-[#1F222A]! dark:text-[#EDEAE2]!"
            }`}
          />
        </div>
      </div>

      <div className="relative z-10 flex flex-col gap-4">
        {navItems.map((item, index) => (
          <AppButton
            key={item.href}
            label={item.name}
            link={item.href}
            onClick={onClose}
            className={`text-2xl! py-4 justify-start! ${
              isLastItemOfNavItems(index, navItems)
                ? "bg-secondary! text-white!"
                : "bg-white! dark:bg-[#2A2E39]! dark:text-[#EDEAE2]!"
            }`}
          />
        ))}
      </div>

      <div className="pt-4 flex flex-wrap gap-3">
        <Badge label={lang("sidebar.navigateBadge")} type="secondary" className="text-[#18181B] rotate-3" />
        <Badge
          label={lang("sidebar.letsGoBadge")}
          type="secondary"
          color="bg-secondary text-white"
          className="-rotate-3"
        />
      </div>
    </aside>
  );
};

export default AppSiderBar;
