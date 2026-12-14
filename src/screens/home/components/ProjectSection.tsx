import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight, Code2, ExternalLink, X } from "lucide-react";
import AppButton from "../../../components/AppButton";
import Badge from "../../../components/Badge";
import { useLang } from "../../../lang";
import { useTheme } from "../../../theme";
import { useRevealScope } from "../../../hooks/useRevealScope";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";

type ProjectCategory = "all" | "fullstack" | "frontend" | "backend";

const PROJECT_BG_SURFACE_MAP: Record<string, string> = {
  "bg-[#FFE066]": "bg-[#FFE066] dark:bg-[#352E20]",
  "bg-[#B2F2BB]": "bg-[#B2F2BB] dark:bg-[#203328]",
  "bg-[#A5D8FF]": "bg-[#A5D8FF] dark:bg-[#1F2E3C]",
  "bg-[#E9D8FD]": "bg-[#E9D8FD] dark:bg-[#2C263B]",
  "bg-[#FF90E8]": "bg-[#FF90E8] dark:bg-[#3B2138]",
  "bg-white": "bg-white dark:bg-[#2A2E39]",
};

const BrutalProjectArt = ({ id, isDark }: { id: string; isDark: boolean }) => {
  const paper = isDark ? "#252934" : "#FAF7F2";
  const yellow = isDark ? "#DFBE4C" : "#FFE066";
  const mint = isDark ? "#76C78D" : "#B2F2BB";
  const sky = isDark ? "#74B4E4" : "#A5D8FF";
  const muted = isDark ? "#3A3F4E" : "#E6E2DF";

  if (id === "honda-orico") {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-full" fill="none">
        <rect x="20" y="16" width="280" height="108" fill={paper} stroke="#18181B" strokeWidth="4" />
        <rect x="20" y="16" width="280" height="24" fill="#18181B" />
        <circle cx="36" cy="28" r="4" fill="#4F46E5" />
        <circle cx="50" cy="28" r="4" fill={yellow} />
        <circle cx="64" cy="28" r="4" fill={mint} />
        <rect x="34" y="52" width="160" height="20" fill={yellow} stroke="#18181B" strokeWidth="3" />
        <rect x="204" y="52" width="82" height="20" fill="#4F46E5" stroke="#18181B" strokeWidth="3" />
        <rect x="34" y="82" width="76" height="30" fill={sky} stroke="#18181B" strokeWidth="3" />
        <rect x="122" y="82" width="76" height="30" fill={mint} stroke="#18181B" strokeWidth="3" />
        <rect x="210" y="82" width="76" height="30" fill={muted} stroke="#18181B" strokeWidth="3" />
      </svg>
    );
  }
  if (id === "ojire-anyware") {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-full" fill="none">
        <rect x="26" y="24" width="110" height="92" fill={paper} stroke="#18181B" strokeWidth="4" />
        <rect x="184" y="24" width="110" height="92" fill={yellow} stroke="#18181B" strokeWidth="4" />
        <path d="M136 70 H184" stroke="#18181B" strokeWidth="5" />
        <circle cx="81" cy="70" r="22" fill="#4F46E5" stroke="#18181B" strokeWidth="4" />
        <rect x="210" y="48" width="58" height="44" fill={sky} stroke="#18181B" strokeWidth="4" />
      </svg>
    );
  }
  if (id === "mcu-app") {
    return (
      <svg viewBox="0 0 320 140" className="w-full h-full" fill="none">
        <rect x="40" y="20" width="240" height="28" fill={paper} stroke="#18181B" strokeWidth="4" />
        <rect x="40" y="58" width="240" height="28" fill={mint} stroke="#18181B" strokeWidth="4" />
        <rect x="40" y="96" width="240" height="28" fill={yellow} stroke="#18181B" strokeWidth="4" />
        <rect x="54" y="28" width="16" height="12" fill="#4F46E5" stroke="#18181B" strokeWidth="2" />
        <rect x="54" y="66" width="16" height="12" fill="#18181B" />
        <rect x="54" y="104" width="16" height="12" fill="#4F46E5" stroke="#18181B" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 140" className="w-full h-full" fill="none">
      <rect x="28" y="22" width="76" height="42" fill={yellow} stroke="#18181B" strokeWidth="4" />
      <rect x="122" y="22" width="76" height="42" fill={sky} stroke="#18181B" strokeWidth="4" />
      <rect x="216" y="22" width="76" height="42" fill={mint} stroke="#18181B" strokeWidth="4" />
      <rect x="64" y="80" width="192" height="38" fill={paper} stroke="#18181B" strokeWidth="4" />
      <path d="M66 64 V80 M160 64 V80 M254 64 V80" stroke="#18181B" strokeWidth="4" />
    </svg>
  );
};

const ProjectSection = () => {
  const { locale, lang } = useLang();
  const { isDark } = useTheme();
  const { cms } = usePortfolioContent();
  const [activeTab, setActiveTab] = useState<ProjectCategory>("all");
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const scopeRef = useRevealScope<HTMLElement>(activeTab);

  useEffect(() => {
    if (!selectedProjectId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProjectId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProjectId]);

  const projects = (cms?.projects ?? []).map((p) => ({
    id: p.slug,
    category: p.category,
    year: p.year,
    bgColor: PROJECT_BG_SURFACE_MAP[p.bgColor] ?? p.bgColor,
    rotate: p.rotate,
    colSpan: p.colSpan,
    artStyle: p.artStyle || p.slug,
    thumbnailUrl: p.thumbnailUrl ?? null,
    liveUrl: p.liveUrl ?? null,
    repoUrl: p.repoUrl ?? null,
    stack: p.stack ?? [],
    title: locale === "id" ? p.titleId : p.titleEn,
    badgeLabel: locale === "id" ? p.badgeLabelId : p.badgeLabelEn,
    description: locale === "id" ? p.descriptionId : p.descriptionEn,
    highlights: locale === "id" ? p.highlightsId : p.highlightsEn,
  }));

  const selectedProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId) ?? null
    : null;

  const menuTabs: { label: string; value: ProjectCategory }[] = [
    { label: lang("projects.tabs.all"), value: "all" },
    { label: lang("projects.tabs.fullstack"), value: "fullstack" },
    { label: lang("projects.tabs.frontend"), value: "frontend" },
    { label: lang("projects.tabs.backend"), value: "backend" },
  ];

  const filteredProjects =
    activeTab === "all"
      ? projects
      : projects.filter((p) => p.category === activeTab);

  return (
    <section ref={scopeRef} id="projects" className="space-y-10 scroll-mt-24">
      <div
        data-reveal=""
        className="flex flex-col md:flex-row justify-between md:items-end gap-6 border-b-4 border-primary dark:border-[#3F4556] pb-4"
      >
        <div>
          <span className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-secondary text-white">
            {lang("projects.eyebrow")}
          </span>
          <h2 className="font-extrabold text-4xl md:text-5xl text-primary dark:text-[#EDEAE2] mt-2">
            {lang("projects.title")}
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {menuTabs.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <AppButton
                key={tab.value}
                label={tab.label}
                type={isActive ? "tertiary" : "primary"}
                onClick={() => setActiveTab(tab.value)}
                className={`text-xs! px-4! py-2! ${
                  isActive
                    ? "bg-primary! text-tertiary! dark:bg-[#DFBE4C]! dark:text-[#18181B]!"
                    : "bg-white! dark:bg-[#2A2E39]! dark:text-[#EDEAE2]!"
                }`}
              />
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {filteredProjects.length === 0 ? (
          <div className="md:col-span-12 p-8 border-4 border-primary bg-white dark:bg-[#2A2E39] font-mono-brutal font-bold text-center text-primary dark:text-[#EDEAE2]">
            {lang("projects.empty")}
          </div>
        ) : (
          filteredProjects.map((project, idx) => (
          <article
            key={project.id}
            data-platform="project-card"
            data-reveal=""
            style={{ "--reveal-delay": `${(idx % 2) * 70}ms` } as CSSProperties}
            onClick={() => setSelectedProjectId(project.id)}
            className={`
              ${activeTab === "all" ? project.colSpan : "md:col-span-6"}
              ${project.rotate}
              group bg-white dark:bg-[#2A2E39] border-4 border-primary
              shadow-[8px_8px_0_0_#18181B]
              hover:rotate-0 hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[12px_12px_0_0_#18181B]
              flex flex-col overflow-hidden cursor-pointer
              transition-all duration-200
            `}
          >
            <div className={`${project.bgColor} border-b-4 border-primary p-4 h-44 flex items-center justify-center overflow-hidden`}>
              <div className="w-full h-full group-hover:scale-105 transition-transform duration-300">
                {project.thumbnailUrl ? (
                  <img
                    src={project.thumbnailUrl}
                    alt={project.title}
                    className="w-full h-full object-cover border-[3px] border-primary"
                  />
                ) : (
                  <BrutalProjectArt id={project.artStyle} isDark={isDark} />
                )}
              </div>
            </div>

            <div className="p-6 flex flex-col justify-between flex-1 space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge
                    label={project.badgeLabel}
                    color="bg-secondary text-white"
                    size={11}
                  />
                  <span className="font-mono-brutal text-xs font-extrabold text-primary/70 dark:text-[#EDEAE2]/70">
                    {project.year}
                  </span>
                </div>

                <h3
                  data-platform="inner-text"
                  data-inner="true"
                  data-text-contour="true"
                  className="font-extrabold text-2xl text-primary dark:text-[#EDEAE2] leading-tight w-fit"
                >
                  {project.title}
                </h3>

                <p className="text-primary/85 dark:text-[#EDEAE2]/85 text-sm leading-relaxed">
                  {project.description}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {project.stack.slice(0, 5).map((tech) => (
                    <span
                      key={tech}
                      className="font-mono-brutal text-[11px] font-bold px-2 py-0.5 border-2 border-primary bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2]"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t-2 border-dashed border-primary/30 dark:border-[#EDEAE2]/20 flex items-center justify-between">
                <span className="font-mono-brutal text-xs font-extrabold underline underline-offset-4 decoration-2 text-primary dark:text-[#EDEAE2] group-hover:text-secondary-dark dark:group-hover:text-[#A5B4FC]">
                  {lang("projects.inspectCta")}
                </span>
                <span className="w-8 h-8 border-2 border-primary bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] flex items-center justify-center group-hover:bg-secondary group-hover:text-white transition-colors">
                  <ArrowUpRight size={18} strokeWidth={2.75} />
                </span>
              </div>
            </div>
          </article>
        ))
        )}
      </div>

      {/* Case Study Brutalist Modal */}
      {selectedProject && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-primary/80 flex items-center justify-center p-4"
          onClick={() => setSelectedProjectId(null)}
        >
          <div
            className="bg-[#FAF7F2] dark:bg-[#252832] text-primary dark:text-[#EDEAE2] border-4 border-primary shadow-[12px_12px_0_0_#FFE066] max-w-xl w-full p-6 md:p-8 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Badge
                  label={`${selectedProject.badgeLabel} // ${selectedProject.year}`}
                  color="bg-secondary text-white"
                  size={11}
                />
                <h3 className="font-extrabold text-2xl md:text-3xl leading-tight">
                  {selectedProject.title}
                </h3>
              </div>

              <AppButton
                label={<X size={20} strokeWidth={3} />}
                type="tertiary"
                onClick={() => setSelectedProjectId(null)}
                className="p-2!"
              />
            </div>

            <p className="text-base font-medium text-primary/90 dark:text-[#EDEAE2]/90">
              {selectedProject.description}
            </p>

            <div className="bg-white dark:bg-[#2A2E39] border-[3px] border-primary p-4 space-y-2">
              <div className="font-mono-brutal text-xs font-extrabold text-secondary-dark dark:text-[#A5B4FC]">
                {lang("projects.highlightsTitle")}
              </div>
              <ul className="list-disc pl-5 space-y-1.5 text-sm font-medium">
                {selectedProject.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap gap-2">
              {selectedProject.stack.map((tech) => (
                <span
                  key={tech}
                  className="font-mono-brutal text-xs font-bold px-2.5 py-1 border-2 border-primary bg-tertiary dark:bg-[#DFBE4C] text-[#18181B]"
                >
                  {tech}
                </span>
              ))}
            </div>

            {(selectedProject.liveUrl || selectedProject.repoUrl) && (
              <div className="flex flex-wrap gap-3 pt-2 border-t-2 border-dashed border-primary/25 dark:border-[#EDEAE2]/20">
                {selectedProject.liveUrl && (
                  <a
                    href={selectedProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono-brutal text-xs font-extrabold px-3 py-1.5 border-[3px] border-primary bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC] shadow-[3px_3px_0_0_#18181B]"
                  >
                    <ExternalLink size={14} /> LIVE DEMO
                  </a>
                )}
                {selectedProject.repoUrl && (
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono-brutal text-xs font-extrabold px-3 py-1.5 border-[3px] border-primary bg-white dark:bg-[#2A2E39] text-primary dark:text-[#EDEAE2] shadow-[3px_3px_0_0_#18181B]"
                  >
                    <Code2 size={14} /> REPOSITORY
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
};

export default ProjectSection;
