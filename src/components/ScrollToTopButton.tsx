import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useLang } from "../lang";

type ScrollToTopButtonProps = {
  hidden?: boolean;
};

const SCROLL_THRESHOLD = 220;

const ScrollToTopButton = ({ hidden = false }: ScrollToTopButtonProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const { lang } = useLang();

  useEffect(() => {
    const onScroll = () => {
      setIsVisible(window.scrollY > SCROLL_THRESHOLD);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleScrollTop = () => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  };

  const active = isVisible && !hidden;

  return (
    <button
      type="button"
      onClick={handleScrollTop}
      aria-label={lang("scrollTop.aria")}
      title={lang("scrollTop.aria")}
      tabIndex={active ? 0 : -1}
      className={`
        fixed bottom-5 right-4 sm:bottom-7 sm:right-7 z-[48]
        inline-flex items-center gap-1.5
        px-3 py-2.5 sm:px-3.5 sm:py-2.5
        bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] border-[3px] border-primary
        shadow-[5px_5px_0_0_#18181B]
        font-mono-brutal font-extrabold text-xs tracking-wider
        cursor-pointer select-none
        hover:bg-secondary hover:text-white hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_0_#18181B]
        active:translate-x-[5px] active:translate-y-[5px] active:shadow-none
        transition-all duration-200
        ${
          active
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-4 pointer-events-none"
        }
      `}
    >
      <ArrowUp size={16} strokeWidth={3} />
      <span>{lang("scrollTop.label")}</span>
    </button>
  );
};

export default ScrollToTopButton;
