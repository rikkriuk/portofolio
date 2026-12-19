import AppButton from "../components/AppButton";
import { useLang } from "../lang";
import { usePortfolioContent } from "../content/PortfolioContentContext";

type AppFooterProps = {
  onOpenLetters?: () => void;
};

const AppFooter = ({ onOpenLetters }: AppFooterProps) => {
  const { lang } = useLang();
  const { cms } = usePortfolioContent();

  const socialMedia = (cms?.profile?.socials ?? []).map((s) => ({
    name: s.label.toUpperCase(),
    url: s.url,
  }));

  const brandDisplay = cms?.profile?.general?.brandName || "";

  return (
    <footer
      data-platform="footer"
      data-breakable="true"
      className="relative mt-24 overflow-visible text-primary dark:text-[#EDEAE2]"
    >
      {/* Jagged Neo-Brutalist Crack FX visible when broken by heavy freefall */}
      <div className="footer-crack-bolt pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
        <span className="font-mono-brutal text-xs font-extrabold px-2.5 py-0.5 bg-secondary text-white border-2 border-primary shadow-[3px_3px_0_0_#18181B] -rotate-3">
          {lang("footer.crack")}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 border-t-4 border-primary dark:border-[#3F4556] bg-[#E6E2DF] dark:bg-[#181A21] overflow-hidden transition-colors">
        <div className="footer-crack-left px-4 min-[920px]:pl-10 lg:pl-24 xl:pl-40 py-8 md:py-10 text-center md:text-start space-y-1 bg-[#E6E2DF] dark:bg-[#181A21]">
          <div className="flex items-center justify-center md:justify-start gap-3.5">
            <h4 className="text-2xl md:text-3xl font-extrabold tracking-tight text-primary dark:text-[#EDEAE2]">
              {brandDisplay}
            </h4>
            {onOpenLetters && (
              <button
                type="button"
                onClick={onOpenLetters}
                aria-label={lang("footer.lettersAria")}
                title={lang("footer.lettersTitle")}
                data-sound="card"
                className="group inline-flex items-center justify-center w-7 h-7 border-2 border-primary/80 dark:border-[#4B5268] bg-[#F3EFE6] dark:bg-[#252832] shadow-[2px_2px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:border-primary hover:shadow-[3px_3px_0_0_#18181B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all duration-150 cursor-pointer shrink-0"
              >
                <svg
                  viewBox="0 0 24 22"
                  fill="none"
                  aria-hidden="true"
                  className="w-3.5 h-3.5 transition-transform duration-150 group-hover:scale-110"
                >
                  <path
                    d="M12 19.6C12 19.6 2.5 13.7 2.5 7.4C2.5 4.4 4.8 2.2 7.7 2.2C9.5 2.2 11 3.2 12 4.6C13 3.2 14.5 2.2 16.3 2.2C19.2 2.2 21.5 4.4 21.5 7.4C21.5 13.7 12 19.6 12 19.6Z"
                    className="fill-[#D98FA3]/45 group-hover:fill-[#E11D48] dark:fill-[#C47F99]/40 dark:group-hover:fill-[#F43F5E] transition-colors duration-150"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
          </div>
          <p className="font-mono-brutal text-xs font-bold text-primary/70 dark:text-[#EDEAE2]/70">
            {lang("footer.roleLine")}
          </p>
        </div>

        <div className="footer-crack-right px-4 md:pr-28 lg:pr-32 xl:pr-44 pt-2 pb-20 md:py-10 flex flex-col items-center md:items-end justify-center space-y-3 bg-[#E6E2DF] dark:bg-[#181A21]">
          <div className="flex flex-wrap justify-center md:justify-end gap-5">
            {socialMedia.map((media) => (
              <AppButton
                key={media.name}
                label={media.name}
                type="ghost"
                link={media.url}
                target={media.url.startsWith("http") ? "_blank" : undefined}
                rel={media.url.startsWith("http") ? "noreferrer" : undefined}
                className="font-mono-brutal p-0! underline underline-offset-4 decoration-2 text-xs md:text-sm"
              />
            ))}
          </div>

          <p className="font-mono-brutal text-primary/70 dark:text-[#EDEAE2]/65 text-[11px] font-bold">
            {lang("footer.copyright")}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default AppFooter;
