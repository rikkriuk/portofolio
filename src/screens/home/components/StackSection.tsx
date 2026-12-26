import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from "react";
import {
  Globe,
  MessageSquareCode,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  Wrench,
} from "lucide-react";
import AppButton from "../../../components/AppButton";
import { useLang } from "../../../lang";
import { useRevealScope } from "../../../hooks/useRevealScope";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";
import { needsDarkIconInvert } from "../../../helpers/skillIcon";

const SOFT_SKILL_STYLES = [
  { icon: Users, bg: "bg-[#FFE066] dark:bg-[#362F21] dark:text-[#FDE68A]" },
  { icon: MessageSquareCode, bg: "bg-[#B2F2BB] dark:bg-[#21352A] dark:text-[#86EFAC]" },
  { icon: Workflow, bg: "bg-[#A5D8FF] dark:bg-[#21303E] dark:text-[#93C5FD]" },
  { icon: ShieldCheck, bg: "bg-[#E9D8FD] dark:bg-[#2E273E] dark:text-[#D5BCFC]" },
];

const SOFT_ICON_MAP = {
  Users,
  MessageSquareCode,
  Workflow,
  ShieldCheck,
  Sparkles,
} as const;

const SOFT_BG_DARK_MAP: Record<string, string> = {
  "bg-[#FFE066]": "bg-[#FFE066] dark:bg-[#362F21] dark:text-[#FDE68A]",
  "bg-[#B2F2BB]": "bg-[#B2F2BB] dark:bg-[#21352A] dark:text-[#86EFAC]",
  "bg-[#A5D8FF]": "bg-[#A5D8FF] dark:bg-[#21303E] dark:text-[#93C5FD]",
  "bg-[#E9D8FD]": "bg-[#E9D8FD] dark:bg-[#2E273E] dark:text-[#D5BCFC]",
};

type Body = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  dragging: boolean;
  phase: number;
};

const ITEM_W = 84;
const ITEM_H = 84;

function launchRandom(b: Body, minSpeed = 3.5, spread = 3.0) {
  const angle = Math.random() * Math.PI * 2;
  const speed = minSpeed + Math.random() * spread;
  b.vx = Math.cos(angle) * speed;
  b.vy = Math.sin(angle) * speed;
  b.vrot = (Math.random() - 0.5) * 4.5;
}

const StackSection = () => {
  const { locale, lang } = useLang();
  const { cms } = usePortfolioContent();
  const scopeRef = useRevealScope<HTMLElement>();
  const arenaRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = useRef<Body[]>([]);

  const cmsTechSkills = cms?.techSkills;
  const techSkills = useMemo(
    () =>
      (cmsTechSkills ?? [])
        .filter((s) => s.showInArena && Boolean(s.iconUrl))
        .map((s) => ({ name: s.name, icon: s.iconUrl as string })),
    [cmsTechSkills],
  );

  const cmsToolSkills = cms?.toolSkills;
  const toolSkills = useMemo(
    () =>
      (cmsToolSkills ?? [])
        .filter((s) => Boolean(s.iconUrl))
        .map((s) => ({ id: s.id, name: s.name, icon: s.iconUrl as string })),
    [cmsToolSkills],
  );

  const cmsSoftSkills = cms?.softSkills;
  const softSkills = useMemo(
    () =>
      (cmsSoftSkills ?? []).map((s, idx) => {
        const fallbackStyle = SOFT_SKILL_STYLES[idx % SOFT_SKILL_STYLES.length];
        const IconComp =
          (s.iconKey &&
            SOFT_ICON_MAP[s.iconKey as keyof typeof SOFT_ICON_MAP]) ||
          fallbackStyle.icon;
        const bg =
          (s.accentBg && SOFT_BG_DARK_MAP[s.accentBg]) ||
          s.accentBg ||
          fallbackStyle.bg;
        return {
          title: (locale === "id" ? s.titleId : s.titleEn) || s.name,
          description: (locale === "id" ? s.descriptionId : s.descriptionEn) || "",
          icon: IconComp,
          bg,
        };
      }),
    [cmsSoftSkills, locale],
  );
  const dragStateRef = useRef<{
    index: number;
    offsetX: number;
    offsetY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    startX: number;
    startY: number;
    vx: number;
    vy: number;
  } | null>(null);

  const computeGridPositions = useCallback(() => {
    const arena = arenaRef.current;
    const width = arena?.clientWidth || 560;
    const height = arena?.clientHeight || 440;
    const cols = 4;
    const rows = Math.max(1, Math.ceil(techSkills.length / cols));
    const cellW = width / cols;
    const cellH = height / rows;

    itemRefs.current.length = techSkills.length;

    return techSkills.map((_, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = Math.max(4, Math.min(width - ITEM_W - 4, col * cellW + (cellW - ITEM_W) / 2));
      const y = Math.max(4, Math.min(height - ITEM_H - 4, row * cellH + (cellH - ITEM_H) / 2));
      return {
        x,
        y,
        vx: 0,
        vy: 0,
        rot: 0,
        vrot: 0,
        dragging: false,
        phase: idx * 0.55,
      };
    });
  }, [techSkills]);

  const resetPositions = useCallback(() => {
    bodiesRef.current = computeGridPositions();
  }, [computeGridPositions]);

  const scatterAll = useCallback(() => {
    bodiesRef.current.forEach((b) => {
      launchRandom(b, 3.2, 3.6);
    });
  }, []);

  useEffect(() => {
    resetPositions();

    let rafId = 0;
    let floatPhase = 0;
    let lastFrameMs = performance.now();
    const hitCooldowns = new Array<number>(techSkills.length).fill(0);
    const rikiState = {
      docX: 0,
      docY: 0,
      vx: 0,
      vy: 0,
      mode: "IDLE",
      swatPower: 0,
      updatedAt: -1000,
    };

    const handleCharMotion = (evt: Event) => {
      const detail = (
        evt as CustomEvent<{
          docX: number;
          docY: number;
          vx: number;
          vy: number;
          mode: string;
          swatPower: number;
        }>
      ).detail;
      if (!detail) return;
      rikiState.docX = detail.docX;
      rikiState.docY = detail.docY;
      rikiState.vx = detail.vx;
      rikiState.vy = detail.vy;
      rikiState.mode = detail.mode;
      rikiState.swatPower = detail.swatPower;
      rikiState.updatedAt = performance.now();
    };

    window.addEventListener("char:arena-motion", handleCharMotion);

    const step = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;
      // Normalize physics to a 60fps baseline so high-refresh displays match 60Hz calm pacing
      const stepScale = dt * 60;
      floatPhase += dt * 1.35;
      const arena = arenaRef.current;
      const width = arena?.clientWidth || 560;
      const height = arena?.clientHeight || 440;
      const bodies = bodiesRef.current;

      // Check collision between 3D Mini Riki and floating skill icons ("kegepak & kesenggol")
      if (arena && rikiState.swatPower > 0 && nowMs - rikiState.updatedAt < 140) {
        const rect = arena.getBoundingClientRect();
        const rx = rikiState.docX - rect.left;
        const rFootY = rikiState.docY - window.scrollY - rect.top;
        const rTopY = rFootY - 52;
        const isDiving = rikiState.mode === "STACK_SWAT_DROP";
        const hitRadius = isDiving ? 64 : 56;

        if (rx >= -55 && rx <= width + 55 && rFootY >= -45 && rTopY <= height + 45) {
          for (let i = 0; i < bodies.length; i++) {
            const b = bodies[i];
            if (!b || b.dragging) continue;
            if (nowMs - hitCooldowns[i] < 165) continue;

            const bx = b.x + ITEM_W / 2;
            const by = b.y + ITEM_H / 2;
            const closestY = Math.max(rTopY, Math.min(rFootY + 10, by));
            const dx = bx - rx;
            const dy = by - closestY;
            const dist = Math.hypot(dx, dy);

            if (dist < hitRadius) {
              hitCooldowns[i] = nowMs;
              const baseAngle =
                dist > 2 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
              const scatterAngle = baseAngle + (Math.random() - 0.5) * 1.45;
              const launchSpeed = (4.5 + Math.random() * 4.5) * rikiState.swatPower;

              b.vx = Math.max(
                -12,
                Math.min(
                  12,
                  Math.cos(scatterAngle) * launchSpeed + (rikiState.vx / 140) * 0.45
                )
              );
              b.vy = Math.max(
                -12,
                Math.min(
                  12,
                  Math.sin(scatterAngle) * launchSpeed + (rikiState.vy / 140) * 0.35
                )
              );
              b.vrot = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 4.5);
              b.x = Math.max(
                0,
                Math.min(width - ITEM_W, b.x + Math.cos(scatterAngle) * 4)
              );
              b.y = Math.max(
                0,
                Math.min(height - ITEM_H, b.y + Math.sin(scatterAngle) * 4)
              );

              window.dispatchEvent(
                new CustomEvent("char:arena-hit", {
                  detail: {
                    docX: rect.left + bx,
                    docY: rect.top + window.scrollY + by,
                  },
                })
              );
            }
          }
        }
      }

      // Integrate positions & wall bounces
      const linDamp = Math.pow(0.972, stepScale);
      const rotDamp = Math.pow(0.945, stepScale);
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (!b.dragging) {
          b.x += b.vx * stepScale;
          b.y += b.vy * stepScale;
          b.rot += b.vrot * stepScale;

          // Friction damping
          b.vx *= linDamp;
          b.vy *= linDamp;
          b.vrot *= rotDamp;

          if (Math.abs(b.vx) < 0.03) b.vx = 0;
          if (Math.abs(b.vy) < 0.03) b.vy = 0;
          if (Math.abs(b.vrot) < 0.03) {
            b.vrot = 0;
          }

          // Wall collisions
          const maxX = Math.max(0, width - ITEM_W);
          const maxY = Math.max(0, height - ITEM_H);

          if (b.x < 0) {
            b.x = 0;
            b.vx = Math.abs(b.vx) * 0.72;
            b.vrot += (Math.random() - 0.5) * 2.2;
          } else if (b.x > maxX) {
            b.x = maxX;
            b.vx = -Math.abs(b.vx) * 0.72;
            b.vrot += (Math.random() - 0.5) * 2.2;
          }

          if (b.y < 0) {
            b.y = 0;
            b.vy = Math.abs(b.vy) * 0.72;
            b.vrot += (Math.random() - 0.5) * 2.2;
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy) * 0.72;
            b.vrot += (Math.random() - 0.5) * 2.2;
          }
        }
      }

      // Elastic icon-to-icon collisions (pool-ball scatter!)
      const minDist = 66;
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i];
          const b = bodies[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) * 0.5;
            if (!a.dragging) {
              a.x -= nx * overlap;
              a.y -= ny * overlap;
            }
            if (!b.dragging) {
              b.x += nx * overlap;
              b.y += ny * overlap;
            }

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const impact = dvx * nx + dvy * ny;
            if (impact > 0) {
              const impulse = impact * 0.7;
              if (!a.dragging) {
                a.vx -= nx * impulse;
                a.vy -= ny * impulse;
              }
              if (!b.dragging) {
                b.vx += nx * impulse;
                b.vy += ny * impulse;
              }
            }
          }
        }
      }

      // Apply DOM transforms per frame
      for (let i = 0; i < bodies.length; i++) {
        const el = itemRefs.current[i];
        const b = bodies[i];
        if (!el || !b) continue;
        const floatY = b.dragging ? 0 : Math.sin(floatPhase + b.phase) * 4;
        const scale = b.dragging ? 1.18 : 1;
        el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${(b.y + floatY).toFixed(1)}px, 0) rotate(${b.rot.toFixed(1)}deg) scale(${scale})`;
        el.style.zIndex = b.dragging ? "30" : "10";
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("char:arena-motion", handleCharMotion);
    };
  }, [resetPositions, techSkills.length]);

  const handlePointerDown = (index: number, e: React.PointerEvent<HTMLDivElement>) => {
    const arena = arenaRef.current;
    const b = bodiesRef.current[index];
    if (!arena || !b) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = arena.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;

    b.dragging = true;
    b.vx = 0;
    b.vy = 0;
    b.vrot = 0;

    dragStateRef.current = {
      index,
      offsetX: pointerX - b.x,
      offsetY: pointerY - b.y,
      lastX: pointerX,
      lastY: pointerY,
      lastTime: e.timeStamp,
      startX: pointerX,
      startY: pointerY,
      vx: 0,
      vy: 0,
    };
  };

  const handlePointerMove = (index: number, e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const arena = arenaRef.current;
    const b = bodiesRef.current[index];
    if (!drag || drag.index !== index || !arena || !b) return;

    const rect = arena.getBoundingClientRect();
    const pointerX = e.clientX - rect.left;
    const pointerY = e.clientY - rect.top;
    const now = e.timeStamp;
    const dt = Math.max(8, now - drag.lastTime);

    const maxX = Math.max(0, arena.clientWidth - ITEM_W);
    const maxY = Math.max(0, arena.clientHeight - ITEM_H);

    b.x = Math.max(0, Math.min(maxX, pointerX - drag.offsetX));
    b.y = Math.max(0, Math.min(maxY, pointerY - drag.offsetY));

    const instVx = ((pointerX - drag.lastX) / dt) * 16;
    const instVy = ((pointerY - drag.lastY) / dt) * 16;
    drag.vx = drag.vx * 0.4 + instVx * 0.6;
    drag.vy = drag.vy * 0.4 + instVy * 0.6;
    drag.lastX = pointerX;
    drag.lastY = pointerY;
    drag.lastTime = now;
  };

  const handlePointerUp = (index: number, e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    const arena = arenaRef.current;
    const b = bodiesRef.current[index];
    if (!drag || drag.index !== index || !b) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    b.dragging = false;

    const rect = arena?.getBoundingClientRect();
    const endX = rect ? e.clientX - rect.left : drag.lastX;
    const endY = rect ? e.clientY - rect.top : drag.lastY;
    const movedDist = Math.hypot(endX - drag.startX, endY - drag.startY);

    if (movedDist < 6) {
      // Single click/tap gently nudges it in a random direction
      launchRandom(b, 4.0, 3.0);
    } else {
      // Throw velocity from drag gesture
      b.vx = Math.max(-10, Math.min(10, drag.vx * 0.48));
      b.vy = Math.max(-10, Math.min(10, drag.vy * 0.48));
      b.vrot = Math.max(-4.5, Math.min(4.5, (drag.vx - drag.vy) * 0.14));
    }

    dragStateRef.current = null;
  };

  return (
    <section ref={scopeRef} id="stack" className="space-y-12 scroll-mt-24">
      <div
        data-reveal=""
        className="flex flex-col md:flex-row justify-between md:items-end gap-4 border-b-4 border-primary dark:border-[#3F4556] pb-4"
      >
        <div>
          <span className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-primary dark:bg-[#DFBE4C] text-tertiary dark:text-[#18181B]">
            {lang("stack.eyebrow")}
          </span>
          <h2 className="font-extrabold text-4xl md:text-5xl text-primary dark:text-[#EDEAE2] mt-2 w-fit">
            {lang("stack.title")}
          </h2>
        </div>
        <p className="font-mono-brutal text-xs md:text-sm font-bold text-primary/80 dark:text-[#EDEAE2]/80">
          {lang("stack.subtitle")}
        </p>
      </div>

      {/* Side-by-Side: Throwable Floating Tech Arena (Left) + Soft Skills & Languages (Right) */}
      <div className="grid grid-cols-1 min-[920px]:grid-cols-[1.35fr_1fr] gap-10 lg:gap-14 items-start">
        <div
          data-reveal=""
          style={{ "--reveal-delay": "60ms" } as CSSProperties}
          className="space-y-6"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-mono-brutal text-sm font-extrabold uppercase tracking-wider px-3 py-1 bg-tertiary dark:bg-[#DFBE4C] text-[#18181B] border-2 border-primary inline-block">
                {lang("stack.techHeading")}
              </h3>

              <div className="flex items-center gap-2">
                <AppButton
                  label={
                    <span className="flex items-center gap-1 text-[11px]">
                      <Sparkles size={13} /> {lang("stack.scatter")}
                    </span>
                  }
                  type="tertiary"
                  onClick={scatterAll}
                  className="py-1.5! px-3!"
                />
                <AppButton
                  label={
                    <span className="flex items-center gap-1 text-[11px]">
                      <RotateCcw size={13} /> {lang("stack.reset")}
                    </span>
                  }
                  onClick={resetPositions}
                  className="py-1.5! px-3! bg-white! dark:bg-[#2A2E39]! dark:text-[#EDEAE2]!"
                />
              </div>
            </div>

            {/* Open Physics Playground (No individual cards or meters) */}
            <div
              ref={arenaRef}
              data-platform="stack-arena"
              className="relative w-full h-[450px] sm:h-[430px] border-[3px] border-dashed border-primary/45 dark:border-[#4A5066] bg-[#F5EFE6]/50 dark:bg-[#262A35] overflow-hidden select-none"
            >
              {techSkills.map((tech, idx) => {
                const needsInvert = needsDarkIconInvert(tech.name, tech.icon);
                return (
                  <div
                    key={tech.name}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    onPointerDown={(e) => handlePointerDown(idx, e)}
                    onPointerMove={(e) => handlePointerMove(idx, e)}
                    onPointerUp={(e) => handlePointerUp(idx, e)}
                    onPointerCancel={(e) => handlePointerUp(idx, e)}
                    style={{ width: ITEM_W, height: ITEM_H }}
                    className="absolute top-0 left-0 flex flex-col items-center justify-center text-center gap-1.5 cursor-grab active:cursor-grabbing touch-none will-change-transform"
                  >
                    <img
                      src={tech.icon}
                      alt={tech.name}
                      draggable={false}
                      className={`w-12 h-12 sm:w-13 sm:h-13 object-contain pointer-events-none drop-shadow-[3px_3px_0_rgba(24,24,27,0.22)] ${
                        needsInvert ? "dark:invert" : "stack-tech-icon"
                      }`}
                    />
                    <span className="font-mono-brutal font-extrabold text-[10px] sm:text-[11px] leading-tight text-primary dark:text-[#EDEAE2] pointer-events-none">
                      {tech.name}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {toolSkills.length > 0 && (
            <div className="pt-2 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono-brutal text-sm font-extrabold uppercase tracking-wider px-3 py-1 bg-[#A5D8FF] dark:bg-[#21303E] text-[#18181B] dark:text-[#93C5FD] border-2 border-primary inline-flex items-center gap-2">
                  <Wrench size={14} strokeWidth={2.5} />
                  <span>{lang("stack.toolsHeading")}</span>
                </h3>
                <span className="font-mono-brutal text-[11px] font-bold text-primary/65 dark:text-[#EDEAE2]/65">
                  {toolSkills.length} TOOLS
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {toolSkills.map((tool) => {
                  const needsInvert = needsDarkIconInvert(tool.name, tool.icon);
                  return (
                    <div
                      key={tool.id}
                      data-platform="tool-card"
                      data-sound="card"
                      className="group bg-white dark:bg-[#2A2E39] border-[3px] border-primary px-3 py-2.5 shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] hover:bg-[#FFF9DB] dark:hover:bg-[#323746] transition-all flex items-center gap-2.5 select-none"
                    >
                      <div className="w-8 h-8 shrink-0 flex items-center justify-center bg-[#FAF7F2] dark:bg-[#1F222A] border-2 border-primary p-1 group-hover:-rotate-3 transition-transform">
                        <img
                          src={tool.icon}
                          alt={tool.name}
                          draggable={false}
                          className={`w-full h-full object-contain pointer-events-none ${
                            needsInvert ? "dark:invert" : ""
                          }`}
                        />
                      </div>
                      <span className="font-mono-brutal font-extrabold text-[11px] leading-tight text-primary dark:text-[#EDEAE2] truncate">
                        {tool.name}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Soft Skills & Languages */}
        <div className="space-y-6">
          <h3
            data-reveal=""
            className="font-mono-brutal text-sm font-extrabold uppercase tracking-wider px-3 py-1 bg-secondary text-white border-2 border-primary inline-block"
          >
            {lang("stack.softHeading")}
          </h3>

          <div className="space-y-4">
            {softSkills.map((skill, idx) => {
              const IconComp = skill.icon;
              return (
                <div
                  key={idx}
                  data-platform="soft-skill"
                  data-reveal=""
                  style={{ "--reveal-delay": `${(idx + 1) * 55}ms` } as CSSProperties}
                  className="bg-white dark:bg-[#2A2E39] border-[3px] border-primary p-4 shadow-[5px_5px_0_0_#18181B] flex items-start gap-4 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[7px_7px_0_0_#18181B] transition-all"
                >
                  <div
                    className={`text-[#18181B] ${skill.bg} p-2.5 border-[3px] border-primary shrink-0`}
                  >
                    <IconComp size={20} strokeWidth={2.5} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-extrabold text-base leading-tight text-primary dark:text-[#EDEAE2]">
                      {skill.title}
                    </h4>
                    <p className="text-xs sm:text-sm text-primary/80 dark:text-[#EDEAE2]/80 leading-relaxed">
                      {skill.description}
                    </p>
                  </div>
                </div>
              );
            })}

            {/* Languages from CV */}
            <div
              data-reveal=""
              style={{ "--reveal-delay": "240ms" } as CSSProperties}
              className="bg-[#FAF7F2] dark:bg-[#2A2E39] border-[3px] border-primary p-4 shadow-[5px_5px_0_0_#18181B] flex items-center justify-between gap-4 flex-wrap"
            >
              <div className="flex items-center gap-2.5 font-extrabold text-sm text-primary dark:text-[#EDEAE2]">
                <Globe size={18} strokeWidth={2.5} />
                <span>{lang("stack.languagesHeading")}</span>
              </div>
              <div className="flex flex-wrap gap-2 font-mono-brutal text-[11px] font-bold">
                {(cms?.profile?.languages ?? []).map((item, idx) => (
                  <span
                    key={idx}
                    className={`px-2.5 py-1 border-2 border-primary ${
                      item.variant === "mint"
                        ? "bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC]"
                        : "bg-white dark:bg-[#323745] text-primary dark:text-[#EDEAE2]"
                    }`}
                  >
                    {locale === "id" ? item.labelId : item.labelEn}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default StackSection;
