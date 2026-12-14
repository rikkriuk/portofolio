import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight, X } from "lucide-react";
import AppButton from "../../../components/AppButton";
import Badge from "../../../components/Badge";
import { isYearDateNotPassed } from "../../../helpers/time";
import { useLang } from "../../../lang";
import { useRevealScope } from "../../../hooks/useRevealScope";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";

const BOOTCAMP_DARK_MAP: Record<string, string> = {
  "bg-[#B2F2BB] -rotate-2": "bg-[#B2F2BB] dark:bg-[#213329] -rotate-2",
  "bg-[#FFE066] rotate-1": "bg-[#FFE066] dark:bg-[#352E20] rotate-1",
  "bg-[#A5D8FF] -rotate-1": "bg-[#A5D8FF] dark:bg-[#1F2E3C] -rotate-1",
  "bg-[#E9D8FD] rotate-2": "bg-[#E9D8FD] dark:bg-[#2C263B] rotate-2",
};

const EducationSection = () => {
  const { locale, lang } = useLang();
  const { cms } = usePortfolioContent();
  const scopeRef = useRevealScope<HTMLElement>();
  const [selectedRef, setSelectedRef] = useState<{
    kind: "edu" | "bootcamp";
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!selectedRef) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedRef(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedRef]);

  const _renderStatus = (startAt: number, endAt: number, isOngoingFlag?: boolean) =>
    isOngoingFlag === false
      ? `${startAt} – ${endAt}`
      : isYearDateNotPassed(endAt)
        ? `${startAt} – ${lang("education.present")}`
        : `${startAt} – ${endAt}`;

  const educations = (cms?.educations ?? []).map((e) => ({
    name: e.name,
    degree: locale === "id" ? e.degreeOrProgramId : e.degreeOrProgramEn,
    location: e.location,
    summary: locale === "id" ? e.summaryId : e.summaryEn,
    highlights: locale === "id" ? e.highlightsId : e.highlightsEn,
    tags: locale === "id" ? e.tagsId : e.tagsEn,
    startAt: e.startAt ?? 2026,
    endAt: e.endAt ?? 2030,
    isOngoing: e.isOngoing,
    rotate: e.cardClass || "-rotate-1",
  }));

  const bootcamps = (cms?.bootcamps ?? []).map((b) => ({
    name: b.name,
    program: locale === "id" ? b.degreeOrProgramId : b.degreeOrProgramEn,
    serviceBy: (locale === "id" ? b.serviceById : b.serviceByEn) || "",
    period: (locale === "id" ? b.periodLabelId : b.periodLabelEn) || "",
    location: b.location,
    summary: locale === "id" ? b.summaryId : b.summaryEn,
    highlights: locale === "id" ? b.highlightsId : b.highlightsEn,
    tags: locale === "id" ? b.tagsId : b.tagsEn,
    className:
      BOOTCAMP_DARK_MAP[b.cardClass] ??
      (b.cardClass || "bg-[#B2F2BB] dark:bg-[#213329] -rotate-2"),
  }));

  const selectedItem = (() => {
    if (!selectedRef) return null;
    if (selectedRef.kind === "edu") {
      const edu = educations[selectedRef.index];
      if (!edu) return null;
      const isCurrent =
        typeof edu.isOngoing === "boolean"
          ? edu.isOngoing && isYearDateNotPassed(edu.endAt)
          : isYearDateNotPassed(edu.endAt);
      return {
        kind: lang("education.kindEducation"),
        title: edu.name,
        subtitle: edu.degree,
        location: edu.location,
        period: _renderStatus(edu.startAt, edu.endAt, edu.isOngoing),
        badgeColor: isCurrent
          ? "bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC]"
          : "bg-[#E6E2DF] dark:bg-[#323745] text-[#18181B] dark:text-[#EDEAE2]",
        summary: edu.summary,
        highlights: edu.highlights,
        tags: edu.tags,
      };
    }
    const bc = bootcamps[selectedRef.index];
    if (!bc) return null;
    return {
      kind: lang("education.kindBootcamp"),
      title: bc.name,
      subtitle: bc.program,
      location: bc.location,
      period: bc.period,
      badgeColor: "bg-white dark:bg-[#323745] text-[#18181B] dark:text-[#EDEAE2]",
      summary: bc.summary,
      highlights: bc.highlights,
      tags: bc.tags,
    };
  })();

  return (
    <section ref={scopeRef} className="grid grid-cols-1 lg:grid-cols-2 gap-14">
      <div>
        <div
          data-reveal=""
          className="border-b-4 border-primary dark:border-[#3F4556] pb-3 mb-8 flex items-end justify-between gap-2"
        >
          <div>
            <span className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] border-2 border-primary">
              {lang("education.eduEyebrow")}
            </span>
            <h2 className="font-extrabold text-4xl text-primary dark:text-[#EDEAE2] mt-2">
              {lang("education.eduTitle")}
            </h2>
          </div>
          <span className="font-mono-brutal text-[11px] font-bold text-primary/70 dark:text-[#EDEAE2]/70">
            {lang("education.clickHint")}
          </span>
        </div>

        <div className="border-l-4 border-primary dark:border-[#4A5066] pl-6 space-y-6">
          {educations.map((education, index) => {
            const isCurrent = isYearDateNotPassed(education.endAt);
            const periodLabel = _renderStatus(education.startAt, education.endAt);
            const badgeColor = isCurrent
              ? "bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC]"
              : "bg-[#E6E2DF] dark:bg-[#323745] text-[#18181B] dark:text-[#EDEAE2]";

            return (
              <button
                key={index}
                type="button"
                data-platform="edu-card"
                data-reveal=""
                style={{ "--reveal-delay": `${(index + 1) * 75}ms` } as CSSProperties}
                onClick={() => setSelectedRef({ kind: "edu", index })}
                className={`w-full text-left relative bg-white dark:bg-[#2A2E39] text-primary dark:text-[#EDEAE2] p-5 border-4 border-primary shadow-[6px_6px_0_0_#18181B] space-y-2 ${education.rotate} hover:rotate-0 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[9px_9px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer group`}
              >
                <span className="absolute -left-[34px] top-6 w-4 h-4 bg-tertiary dark:bg-[#DFBE4C] border-2 border-primary" />
                <div className="flex items-center justify-between gap-2">
                  <Badge label={periodLabel} color={badgeColor} size={11} />
                  <ArrowUpRight
                    size={18}
                    strokeWidth={2.75}
                    className="opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                  />
                </div>
                <h3 className="font-extrabold text-xl text-primary dark:text-[#EDEAE2] leading-tight">
                  {education.name}
                </h3>
                <p className="text-primary/80 dark:text-[#EDEAE2]/80 font-medium text-sm md:text-base">
                  {education.degree} • {education.location}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div
          data-reveal=""
          className="border-b-4 border-primary dark:border-[#3F4556] pb-3 mb-8 flex items-end justify-between gap-2"
        >
          <div>
            <span className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-secondary text-white border-2 border-primary">
              {lang("education.bootcampEyebrow")}
            </span>
            <h2 className="font-extrabold text-4xl text-primary dark:text-[#EDEAE2] mt-2">
              {lang("education.bootcampTitle")}
            </h2>
          </div>
          <span className="font-mono-brutal text-[11px] font-bold text-primary/70 dark:text-[#EDEAE2]/70">
            {lang("education.clickHint")}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {bootcamps.map((bootcamp, index) => (
            <button
              key={index}
              type="button"
              data-platform="bootcamp-card"
              data-reveal=""
              style={{ "--reveal-delay": `${((index % 2) + Math.floor(index / 2)) * 60}ms` } as CSSProperties}
              onClick={() => setSelectedRef({ kind: "bootcamp", index })}
              className={`text-left text-[#18181B] dark:text-[#EDEAE2] p-5 border-4 border-primary shadow-[6px_6px_0_0_#18181B] space-y-2 hover:rotate-0 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[9px_9px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer group ${bootcamp.className}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-brutal text-[10px] font-extrabold px-2 py-0.5 bg-white dark:bg-[#1F222A] text-[#18181B] dark:text-[#EDEAE2] border-2 border-primary inline-block">
                  {bootcamp.period}
                </span>
                <ArrowUpRight
                  size={16}
                  strokeWidth={2.75}
                  className="text-[#18181B] dark:text-[#EDEAE2] opacity-70 group-hover:opacity-100"
                />
              </div>
              <h3 className="font-extrabold text-xl text-[#18181B] dark:text-[#EDEAE2] leading-tight">
                {bootcamp.name}
              </h3>
              <p className="font-mono-brutal text-[#18181B]/90 dark:text-[#EDEAE2]/85 font-bold text-xs">
                {bootcamp.program}
              </p>
              <p className="font-mono-brutal text-[#18181B]/70 dark:text-[#EDEAE2]/70 font-bold text-[10px]">
                {bootcamp.serviceBy}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Education / Bootcamp Program Detail Modal */}
      {selectedItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-primary/80 flex items-center justify-center p-4"
          onClick={() => setSelectedRef(null)}
        >
          <div
            className="bg-[#FAF7F2] dark:bg-[#252832] text-primary dark:text-[#EDEAE2] border-4 border-primary shadow-[12px_12px_0_0_#FFE066] max-w-lg w-full p-6 md:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <Badge
                    label={selectedItem.kind}
                    color="bg-secondary text-white"
                    size={11}
                  />
                  <Badge
                    label={selectedItem.period}
                    color={selectedItem.badgeColor}
                    size={11}
                  />
                </div>
                <h3 className="font-extrabold text-2xl leading-tight">
                  {selectedItem.title}
                </h3>
                <p className="font-mono-brutal text-xs font-bold text-secondary-dark dark:text-[#A5B4FC]">
                  {selectedItem.subtitle} • {selectedItem.location}
                </p>
              </div>

              <AppButton
                label={<X size={20} strokeWidth={3} />}
                type="tertiary"
                onClick={() => setSelectedRef(null)}
                className="p-2!"
              />
            </div>

            <p className="text-sm md:text-base font-medium text-primary/90 dark:text-[#EDEAE2]/90 leading-relaxed">
              {selectedItem.summary}
            </p>

            <div className="bg-white dark:bg-[#2A2E39] border-[3px] border-primary p-4 space-y-2">
              <div className="font-mono-brutal text-xs font-extrabold text-secondary-dark dark:text-[#A5B4FC]">
                {lang("education.highlightsTitle")}
              </div>
              <ul className="list-disc pl-5 space-y-1.5 text-sm font-medium">
                {selectedItem.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedItem.tags.map((tag) => (
                <span
                  key={tag}
                  className="font-mono-brutal text-xs font-bold px-2.5 py-1 border-2 border-primary bg-tertiary dark:bg-[#DFBE4C] text-[#18181B]"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default EducationSection;
