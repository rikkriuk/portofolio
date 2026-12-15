import type { CSSProperties } from "react";
import Badge from "../../../components/Badge";
import { isYearDateNotPassed } from "../../../helpers/time";
import { useLang } from "../../../lang";
import { useRevealScope } from "../../../hooks/useRevealScope";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";

const WorkSection = () => {
  const { locale, lang } = useLang();
  const { cms } = usePortfolioContent();
  const scopeRef = useRevealScope<HTMLElement>();

  const workExperiences = (cms?.experiences ?? []).map((exp) => ({
    companyName: exp.companyName,
    shortCode: exp.shortCode,
    logoUrl: exp.logoUrl ?? null,
    companyAddress: locale === "id" ? exp.addressId : exp.addressEn,
    roles: (exp.roles || []).map((r) => ({
      name: locale === "id" ? r.nameId : r.nameEn,
      position: locale === "id" ? r.positionId : r.positionEn,
      startAt: r.startAt,
      endAt: r.endAt,
      isOngoing: r.isOngoing,
      description: locale === "id" ? r.descriptionId : r.descriptionEn,
    })),
  }));

  const _renderDetailPosition = (
    startAt: number,
    endAt: number,
    position: string,
    explicitOngoing?: boolean
  ) => {
    const isOngoing =
      typeof explicitOngoing === "boolean"
        ? explicitOngoing && isYearDateNotPassed(endAt)
        : isYearDateNotPassed(endAt);
    const label = isOngoing
      ? `${position} | ${startAt} - ${lang("work.present")}`
      : `${position} | ${startAt} - ${endAt}`;

    return {
      label,
      badgeColor: isOngoing
        ? "bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC]"
        : "bg-[#E6E2DF] dark:bg-[#323745] text-[#18181B] dark:text-[#EDEAE2]",
    };
  };

  return (
    <section ref={scopeRef} id="experience" className="space-y-10 scroll-mt-24">
      <div
        data-reveal=""
        className="flex flex-col md:flex-row justify-between md:items-end gap-4 border-b-4 border-primary dark:border-[#3F4556] pb-4"
      >
        <div>
          <span className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-primary dark:bg-[#DFBE4C] text-[#B2F2BB] dark:text-[#18181B]">
            {lang("work.eyebrow")}
          </span>
          <h2 className="font-extrabold text-4xl md:text-5xl text-primary dark:text-[#EDEAE2] mt-2 w-fit">
            {lang("work.title")}
          </h2>
        </div>
        <p className="font-mono-brutal text-xs md:text-sm font-bold text-primary/80 dark:text-[#EDEAE2]/80">
          {lang("work.subtitle")}
        </p>
      </div>

      <div className="space-y-8">
        {workExperiences.map((job, index) => (
          <div
            key={`${job.companyName}-${index}`}
            data-platform="work-card"
            data-reveal=""
            style={{ "--reveal-delay": `${60 + index * 70}ms` } as CSSProperties}
            className="p-6 md:p-10 border-4 border-primary shadow-[10px_10px_0_0_#18181B] bg-white dark:bg-[#2A2E39] text-primary dark:text-[#EDEAE2]"
          >
            <div className="grid grid-cols-1 min-[920px]:grid-cols-[34%_66%] gap-8">
              <div className="flex flex-row min-[920px]:flex-col items-center min-[920px]:items-start gap-4">
                <div
                  data-platform="inner-badge"
                  data-inner="true"
                  className="w-16 h-16 shrink-0 bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] border-4 border-primary shadow-[5px_5px_0_0_#18181B] flex items-center justify-center font-extrabold text-lg overflow-hidden"
                >
                  {job.logoUrl ? (
                    <img
                      src={job.logoUrl}
                      alt={job.companyName}
                      className="w-full h-full object-contain bg-white dark:bg-[#252832] p-1"
                    />
                  ) : (
                    job.shortCode
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="font-extrabold text-xl md:text-2xl leading-tight">
                    {job.companyName}
                  </h3>
                  <p className="font-mono-brutal text-secondary-dark dark:text-[#A5B4FC] text-xs md:text-sm font-bold">
                    {job.companyAddress}
                  </p>
                </div>
              </div>

              <div className="space-y-8">
                {job.roles.map((role, roleIdx) => {
                  const { label, badgeColor } = _renderDetailPosition(
                    role.startAt,
                    role.endAt,
                    role.position,
                    role.isOngoing
                  );
                  return (
                    <div
                      key={roleIdx}
                      data-reveal=""
                      style={{ "--reveal-delay": `${(roleIdx + 1) * 75}ms` } as CSSProperties}
                      className="relative border-l-4 border-primary dark:border-[#4A5066] pl-6 space-y-3"
                    >
                      <span className="absolute -left-[10px] top-1.5 w-4 h-4 bg-secondary border-2 border-primary" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4
                          data-platform="inner-text"
                          data-inner="true"
                          data-text-contour="true"
                          className="text-primary dark:text-[#EDEAE2] font-extrabold text-lg md:text-xl w-fit"
                        >
                          {role.name}
                        </h4>
                        <Badge label={label} color={badgeColor} size={11} />
                      </div>
                      <p className="text-primary/85 dark:text-[#EDEAE2]/85 text-sm md:text-base leading-relaxed">
                        {role.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default WorkSection;
