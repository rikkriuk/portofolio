import { useEffect, useState, type CSSProperties } from "react";
import AppButton from "../../../components/AppButton";
import Badge from "../../../components/Badge";
import { ArrowDownRight, Sparkles } from "lucide-react";
import { useLang } from "../../../lang";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";

type HeroSectionProps = {
  onOpenResume: () => void;
};

type FanCardSpec = {
  id: string;
  line: string;
  symbol: string;
  snippet: string;
  tag: string;
  bg: string;
  symbolClass: string;
  baseX: string;
  baseY: string;
  baseRot: string;
  dealDelay: string;
  zIndexClass: string;
};

const FAN_SIDE_CARDS: FanCardSpec[] = [
  {
    id: "code-jsx",
    line: "01",
    symbol: "</>",
    snippet: "<App />",
    tag: "UI",
    bg: "bg-tertiary text-primary dark:bg-[#362F21] dark:text-[#FDE68A]",
    symbolClass: "text-primary dark:text-[#FDE68A]",
    baseX: "-116px",
    baseY: "30px",
    baseRot: "-20deg",
    dealDelay: "280ms",
    zIndexClass: "z-10 hover:z-40",
  },
  {
    id: "code-api",
    line: "02",
    symbol: "{ }",
    snippet: "{ ok: 200 }",
    tag: "API",
    bg: "bg-[#A5D8FF] text-primary dark:bg-[#21303E] dark:text-[#93C5FD]",
    symbolClass: "text-primary dark:text-[#93C5FD]",
    baseX: "-58px",
    baseY: "8px",
    baseRot: "-10deg",
    dealDelay: "180ms",
    zIndexClass: "z-20 hover:z-40",
  },
  {
    id: "code-fn",
    line: "04",
    symbol: "=>",
    snippet: "() => dev",
    tag: "TS",
    bg: "bg-[#B2F2BB] text-primary dark:bg-[#21352A] dark:text-[#86EFAC]",
    symbolClass: "text-primary dark:text-[#86EFAC]",
    baseX: "58px",
    baseY: "8px",
    baseRot: "10deg",
    dealDelay: "220ms",
    zIndexClass: "z-20 hover:z-40",
  },
  {
    id: "code-cli",
    line: "05",
    symbol: "$_",
    snippet: "git push",
    tag: "CLI",
    bg: "bg-secondary text-white dark:bg-[#312D5E] dark:text-white",
    symbolClass: "text-tertiary dark:text-[#FDE68A]",
    baseX: "116px",
    baseY: "30px",
    baseRot: "20deg",
    dealDelay: "330ms",
    zIndexClass: "z-10 hover:z-40",
  },
];

function CodeCornerToken({
  line,
  symbol,
  inverted = false,
}: {
  line: string;
  symbol: string;
  inverted?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center leading-none font-mono-brutal font-extrabold shrink-0 text-[10px] sm:text-xs ${inverted ? "rotate-180" : ""}`}
    >
      <span>{symbol}</span>
      <span className="text-[8px] sm:text-[9px] opacity-75 mt-0.5">{line}</span>
    </div>
  );
}

const HeroSection = ({ onOpenResume }: HeroSectionProps) => {
  const [roleIndex, setRoleIndex] = useState(0);
  const [photoFailed, setPhotoFailed] = useState(false);
  const { dict, lang } = useLang();
  const { cms } = usePortfolioContent();
  const rotatingRoles = dict.hero.roles.length > 0 ? dict.hero.roles : ["Developer"];
  const profilePhotoUrl = cms?.profile?.general?.profilePhotoUrl || "";
  const signatureTag = cms?.profile?.general?.signatureTag || "RIKI.TSX";
  const marqueeItems = (cms?.techSkills ?? [])
    .filter((s) => s.showInMarquee && s.iconUrl)
    .map((s) => ({ name: s.name, icon: s.iconUrl as string }));

  useEffect(() => {
    const timer = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % rotatingRoles.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [rotatingRoles.length]);

  return (
    <div id="top" className="min-h-[min(calc(100svh-78px),760px)] flex flex-col justify-between gap-8 pt-6 sm:pt-10 min-[920px]:pt-8 lg:pt-12 pb-1">
      <section className="relative flex-1 flex justify-center min-[920px]:justify-between items-center gap-8 min-[920px]:gap-10 lg:gap-14 flex-col-reverse min-[920px]:flex-row py-2 min-[920px]:py-6">
        <div className="space-y-6 min-[920px]:space-y-7 flex-1 min-[920px]:flex-[1.28] lg:flex-[1.35] w-full">
          <div className="hidden min-[920px]:flex flex-wrap items-center justify-start gap-3">
            <Badge
              label={lang("hero.helloBadge")}
              type="secondary"
              color="bg-tertiary dark:bg-[#DFBE4C] text-[#18181B]"
              className="-rotate-2"
            />
            <Badge
              label={lang("hero.locationBadge")}
              color="bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC]"
              className="rotate-1"
            />
          </div>

          <div className="space-y-4 text-center min-[920px]:text-start">
            <h1 className="text-primary dark:text-[#EDEAE2] text-3xl sm:text-5xl min-[920px]:text-[40px] lg:text-[42px] xl:text-[46px] 2xl:text-[52px] font-extrabold leading-[1.15] tracking-tight">
              <span className="block mb-3">
                <span
                  data-drop-surface="true"
                  data-text-contour="true"
                  className="inline-block"
                >
                  {lang("hero.greetingPrefix")}
                </span>{" "}
                <span
                  data-platform="hero-iam"
                  data-platform-align="right-edge"
                  data-text-contour="true"
                  className="inline-block"
                >
                  {lang("hero.greetingIam")}
                </span>
              </span>
              <span
                data-platform="hero-role"
                data-platform-align="right-edge"
                className="inline-block min-h-[1.45em]"
              >
                <span
                  key={rotatingRoles[roleIndex]}
                  className="animate-brutal-rotate inline-block min-[920px]:whitespace-nowrap px-4 py-1.5 bg-secondary text-white border-4 border-primary shadow-[7px_7px_0_0_#18181B]"
                >
                  {rotatingRoles[roleIndex]}
                </span>
              </span>
            </h1>
          </div>

          <p
            data-platform="hero-bio"
            data-platform-align="right-edge"
            data-text-contour="true"
            className="text-lg md:text-xl font-medium text-primary/90 dark:text-[#EDEAE2]/88 text-center min-[920px]:text-start max-w-2xl mx-auto min-[920px]:mx-0 leading-relaxed"
          >
            {lang("hero.bioStart")}{" "}
            <span className="inline-block font-bold bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] px-2 py-0.5 border-2 border-primary whitespace-nowrap">
              {lang("hero.bioExperience")}
            </span>{" "}
            {lang("hero.bioMiddle")}{" "}
            <span className="font-bold underline decoration-4 decoration-secondary underline-offset-4">
              {lang("hero.bioApps")}
            </span>{" "}
            {lang("hero.bioEnd")}
          </p>

          <div className="flex flex-col sm:flex-row justify-center min-[920px]:justify-start gap-4 sm:gap-5 pt-2">
            <AppButton
              label={
                <span className="flex items-center gap-2 text-lg md:text-xl">
                  {lang("hero.viewResume")}
                  <ArrowDownRight size={22} strokeWidth={3} />
                </span>
              }
              type="tertiary"
              sound="card"
              onClick={onOpenResume}
              className="py-4! px-7!"
            />

            <AppButton
              label={
                <span className="flex items-center gap-2 text-lg md:text-xl">
                  {lang("hero.hireMe")}
                  <Sparkles size={20} strokeWidth={2.75} />
                </span>
              }
              type="secondary"
              link="#contact"
              className="py-4! px-7!"
            />
          </div>
        </div>

        {/* Hero Visual Frame with Curved Fanned Code Cards */}
        <div className="flex-1 min-[920px]:flex-[0.95] flex items-center justify-center min-[920px]:justify-end w-full py-1">
          <div className="hero-card-fan relative w-full max-w-[356px] sm:max-w-[430px] min-[920px]:max-w-[390px] lg:max-w-[468px] xl:max-w-[530px] h-[264px] sm:h-[328px] min-[920px]:h-[336px] xl:h-[398px] flex items-center justify-center select-none">
            {/* 4 Flanking Code Cards Arched Left & Right */}
            {FAN_SIDE_CARDS.map((card) => {
              const fanVars = {
                "--base-x": card.baseX,
                "--base-y": card.baseY,
                "--base-rot": card.baseRot,
                "--deal-delay": card.dealDelay,
              } as CSSProperties;

              return (
                <div
                  key={card.id}
                  aria-hidden="true"
                  style={fanVars}
                  className={`hero-card-fan-item absolute ${card.zIndexClass} w-[148px] h-[212px] sm:w-[196px] sm:h-[278px] xl:w-[228px] xl:h-[322px] border-[3px] sm:border-4 border-primary ${card.bg} shadow-[5px_5px_0_0_#18181B] sm:shadow-[7px_7px_0_0_#18181B] p-2 sm:p-3 flex flex-col justify-between cursor-pointer`}
                >
                  {/* Top Corner Code Tokens on both sides */}
                  <div className="flex items-start justify-between">
                    <CodeCornerToken line={card.line} symbol={card.symbol} />
                    <CodeCornerToken line={card.line} symbol={card.symbol} />
                  </div>

                  {/* Inner Code Editor / Syntax Snippet Box */}
                  <div className="flex-1 my-1 sm:my-2 border-2 border-primary/85 bg-white/25 dark:bg-black/20 flex flex-col items-center justify-center gap-1.5 relative overflow-hidden">
                    <span className={`font-mono-brutal font-extrabold text-2xl sm:text-4xl tracking-tighter leading-none ${card.symbolClass}`}>
                      {card.symbol}
                    </span>
                    <span className="font-mono-brutal text-[9px] sm:text-[11px] font-extrabold tracking-wide px-1.5 py-0.5 border border-primary bg-[#FAF7F2] dark:bg-[#1E2028] text-primary dark:text-[#EDEAE2]">
                      {card.snippet}
                    </span>
                  </div>

                  {/* Inverted Bottom Tokens */}
                  <div className="flex items-end justify-between">
                    <CodeCornerToken line={card.tag} symbol={card.symbol} inverted />
                    <CodeCornerToken line={card.tag} symbol={card.symbol} inverted />
                  </div>
                </div>
              );
            })}

            {/* Center Hero Code Card featuring Riki's Portrait */}
            <div
              data-drop-surface="true"
              style={
                {
                  "--base-x": "0px",
                  "--base-y": "0px",
                  "--base-rot": "0deg",
                  "--deal-delay": "40ms",
                } as CSSProperties
              }
              className="hero-card-fan-item group relative z-30 w-[172px] h-[242px] sm:w-[224px] sm:h-[316px] xl:w-[262px] xl:h-[368px] bg-[#FAF7F2] dark:bg-[#2A2E39] border-4 border-primary shadow-[8px_8px_0_0_#18181B] sm:shadow-[10px_10px_0_0_#18181B] p-2 sm:p-3 flex flex-col cursor-pointer"
            >
              {/* Top Code Header Bar: "<R/>" index + Work Status */}
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-brutal font-extrabold text-[10px] sm:text-xs px-1.5 py-0.5 bg-primary text-tertiary tracking-tight shrink-0">
                  &lt;R/&gt;
                </span>

                <span className="inline-flex items-center gap-1 bg-[#B2F2BB] dark:bg-[#21352A] border-2 border-primary px-1.5 sm:px-2 py-0.5 font-mono-brutal text-[8px] sm:text-[10px] font-extrabold tracking-tight text-primary dark:text-[#86EFAC] shadow-[2px_2px_0_0_#18181B] whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary dark:bg-[#86EFAC] animate-pulse shrink-0" />
                  <span className="sm:hidden">{lang("hero.availableShort")}</span>
                  <span className="hidden sm:inline">{lang("hero.availableLong")}</span>
                </span>
              </div>

              {/* Inner Code-Framed Portrait Viewport */}
              <div className="relative flex-1 my-1.5 sm:my-2 border-[3px] border-primary bg-[#EAE8E1] dark:bg-[#222630] overflow-hidden flex items-center justify-center">
                {profilePhotoUrl && !photoFailed ? (
                  <img
                    src={profilePhotoUrl}
                    alt={cms?.profile?.general?.fullName || "Profile"}
                    onError={() => setPhotoFailed(true)}
                    className="w-full h-full object-cover object-[50%_15%] contrast-[1.04] saturate-[1.06] dark:brightness-[0.9] dark:contrast-[1.04] transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                ) : (
                  <span className="font-mono-brutal font-extrabold text-3xl text-primary/60 dark:text-[#EDEAE2]/60">
                    &lt;R/&gt;
                  </span>
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 shadow-[inset_0_0_20px_rgba(28,27,26,0.12)] dark:shadow-[inset_0_0_24px_rgba(14,16,22,0.35)]"
                />
              </div>

              {/* Bottom Code Signature Strip */}
              <div className="flex items-center justify-between gap-1.5 pt-0.5">
                <span className="font-mono-brutal text-[9px] sm:text-[11px] font-extrabold tracking-tight text-primary dark:text-[#EDEAE2] truncate">
                  {signatureTag}
                </span>
                <span className="font-mono-brutal text-[9px] sm:text-[11px] font-extrabold px-1.5 py-0.5 bg-tertiary dark:bg-[#DFBE4C] border border-primary text-[#18181B] shrink-0">
                  &#123; &#125;
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Sliceable Brutalist Marquee Banner */}
      <div
        data-platform="hero-marquee"
        data-platform-align="right-edge"
        data-sliceable="true"
        className="-mx-4 min-[920px]:-mx-10 lg:-mx-24 xl:-mx-40 relative overflow-visible"
      >
        {/* Cut Void & Slash Energy Beam visible when sliced */}
        <div className="slice-gap-indicator pointer-events-none absolute inset-0 flex items-center justify-center z-0">
          <div className="w-32 h-full bg-[#18181B]/10 dark:bg-white/10 border-x-2 border-dashed border-primary/40 dark:border-white/30" />
        </div>
        <div className="slice-slash-beam pointer-events-none absolute inset-0 flex items-center justify-center z-20">
          <div className="w-2 h-[170%] bg-[#A5D8FF] border-2 border-secondary shadow-[0_0_24px_#4F46E5]" />
        </div>

        {/* Left & Right Marquee Halves with clean diagonal cut edge borders */}
        <div className="marquee-half-left relative z-10 border-y-4 border-primary dark:border-[#3F4556] bg-tertiary dark:bg-[#252934] text-[#18181B] dark:text-[#EDEAE2] py-3.5 overflow-hidden shadow-[0_6px_0_0_#18181B]">
          <div className="animate-marquee">
            {[...marqueeItems, ...marqueeItems].map((item, idx) => {
              const needsInvert =
                item.name.toUpperCase().includes("REMIX") ||
                item.name.toUpperCase().includes("NEXT") ||
                item.icon.endsWith("remix.svg") ||
                item.icon.endsWith("nextjs.svg");
              return (
                <span
                  key={`l-${item.name}-${idx}`}
                  className="font-mono-brutal font-extrabold text-sm md:text-base tracking-wider px-6 inline-flex items-center gap-2.5"
                >
                  <img
                    src={item.icon}
                    alt={item.name}
                    className={`w-5 h-5 object-contain shrink-0 ${needsInvert ? "dark:invert" : ""}`}
                  />
                  <span>{item.name}</span>
                </span>
              );
            })}
          </div>
          {/* Solid black cut-face border along the diagonal slice */}
          <div
            aria-hidden="true"
            className="cut-face-border pointer-events-none absolute top-0 bottom-0 left-1/2 w-1.5 -translate-x-1/2 bg-primary rotate-[14deg] scale-y-125"
          />
        </div>

        <div
          aria-hidden="true"
          className="marquee-half-right absolute inset-0 z-10 border-y-4 border-primary dark:border-[#3F4556] bg-tertiary dark:bg-[#252934] text-[#18181B] dark:text-[#EDEAE2] py-3.5 overflow-hidden shadow-[0_6px_0_0_#18181B] pointer-events-none"
        >
          <div className="animate-marquee">
            {[...marqueeItems, ...marqueeItems].map((item, idx) => {
              const needsInvert =
                item.name.toUpperCase().includes("REMIX") ||
                item.name.toUpperCase().includes("NEXT") ||
                item.icon.endsWith("remix.svg") ||
                item.icon.endsWith("nextjs.svg");
              return (
                <span
                  key={`r-${item.name}-${idx}`}
                  className="font-mono-brutal font-extrabold text-sm md:text-base tracking-wider px-6 inline-flex items-center gap-2.5"
                >
                  <img
                    src={item.icon}
                    alt=""
                    className={`w-5 h-5 object-contain shrink-0 ${needsInvert ? "dark:invert" : ""}`}
                  />
                  <span>{item.name}</span>
                </span>
              );
            })}
          </div>
          <div
            aria-hidden="true"
            className="cut-face-border pointer-events-none absolute top-0 bottom-0 left-1/2 w-1.5 -translate-x-1/2 bg-primary rotate-[14deg] scale-y-125"
          />
        </div>
      </div>
    </div>
  );
};

export default HeroSection;
