type LoadingScreenProps = {
  locale: "id" | "en";
  isExiting: boolean;
  visibleCount: number;
};

const LOADER_DOT_INDICES = [0, 1, 2, 3] as const;

const LoadingScreen = ({ locale, isExiting, visibleCount }: LoadingScreenProps) => {
  return (
    <div
      data-loading-screen="true"
      data-loading-exiting={isExiting ? "true" : "false"}
      aria-live="polite"
      className={`fixed inset-0 z-[58] flex flex-col items-center justify-center px-6 bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2] bg-grid-dots touch-none overscroll-none select-none transition-opacity duration-400 ${
        isExiting ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="font-mono-brutal text-xs font-extrabold tracking-widest uppercase px-3 py-1 bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] border-[3px] border-primary shadow-[4px_4px_0_0_#18181B] mb-8">
        RIKKRIUK.DEV // SYNC
      </div>

      <div className="flex flex-wrap items-end justify-center gap-4 sm:gap-6 pt-16 pb-3 min-h-[124px]">
        <span className="font-extrabold text-3xl sm:text-5xl tracking-tight leading-none select-none">
          LOADING
        </span>

        <div className="flex items-end gap-4 sm:gap-5 pb-1">
          {LOADER_DOT_INDICES.map((dotIdx) => {
            const isShown = dotIdx < visibleCount;
            const accentClass =
              dotIdx % 2 === 0
                ? "bg-tertiary dark:bg-[#DFBE4C]"
                : "bg-[#A5D8FF] dark:bg-[#818CF8]";

            return (
              <div
                key={dotIdx}
                data-loader-dot={dotIdx}
                data-dot-visible={isShown ? "true" : "false"}
                className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-[3px] border-primary shadow-[3px_3px_0_0_#18181B] ${accentClass} ${
                  isShown
                    ? "opacity-100 scale-100"
                    : "opacity-0 scale-0 pointer-events-none"
                }`}
              />
            );
          })}
        </div>
      </div>

      <p className="mt-6 font-mono-brutal text-xs sm:text-sm font-bold text-primary/70 dark:text-[#EDEAE2]/70 tracking-wide text-center">
        {locale === "id" ? "Menyiapkan portofolio..." : "Preparing portfolio..."}
      </p>
    </div>
  );
};

export default LoadingScreen;
