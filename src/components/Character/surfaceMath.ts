import type { TextSample } from "./types";

function parseCssAngleToRad(val: string | undefined): number {
  if (!val || val === "none") return 0;
  const trimmed = val.trim();
  if (trimmed.endsWith("deg")) {
    const num = parseFloat(trimmed);
    return Number.isFinite(num) ? (num * Math.PI) / 180 : 0;
  }
  if (trimmed.endsWith("rad")) {
    const num = parseFloat(trimmed);
    return Number.isFinite(num) ? num : 0;
  }
  return 0;
}

function parseCssMatrixAngleRad(transformStr: string | undefined): number {
  if (!transformStr || transformStr === "none") return 0;
  const match = transformStr.match(/^matrix\(([^)]+)\)$/);
  if (!match) return 0;
  const parts = match[1].split(",").map((s) => parseFloat(s.trim()));
  if (parts.length < 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) {
    return 0;
  }
  return Math.atan2(parts[1], parts[0]);
}

export function getElementTotalRotationRad(el: HTMLElement): number {
  let total = 0;
  let cur: HTMLElement | null = el;
  let depth = 0;
  while (cur && depth < 5 && cur !== document.body && cur !== document.documentElement) {
    const style = getComputedStyle(cur);
    total += parseCssAngleToRad(style.rotate) + parseCssMatrixAngleRad(style.transform);
    cur = cur.parentElement;
    depth++;
  }
  return total;
}

let sharedMetricCtx: CanvasRenderingContext2D | null | undefined;
const glyphDeltaCache = new Map<string, number | null>();

function getMetricContext(): CanvasRenderingContext2D | null {
  if (sharedMetricCtx !== undefined) return sharedMetricCtx;
  if (typeof document === "undefined") {
    sharedMetricCtx = null;
    return null;
  }
  const canvas = document.createElement("canvas");
  sharedMetricCtx = canvas.getContext("2d");
  return sharedMetricCtx;
}

function measureLowercaseCapDelta(
  fontEl: HTMLElement,
  ch: string,
  fontsLoaded: boolean
): number | null {
  if (!/[a-z]/.test(ch)) return 0;
  const ctx = getMetricContext();
  if (!ctx) return null;
  const cs = getComputedStyle(fontEl);
  const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const key = `${fontsLoaded ? "1" : "0"}|${font}|${ch}`;
  if (glyphDeltaCache.has(key)) {
    return glyphDeltaCache.get(key) ?? null;
  }

  ctx.font = font;
  const capMetrics = ctx.measureText("H");
  const chMetrics = ctx.measureText(ch);
  const capAscent = capMetrics.actualBoundingBoxAscent;
  const chAscent = chMetrics.actualBoundingBoxAscent;

  let result: number | null = null;
  if (Number.isFinite(capAscent) && capAscent > 0 && Number.isFinite(chAscent) && chAscent >= 0) {
    result = Math.max(0, capAscent - chAscent);
  }
  if (glyphDeltaCache.size > 400) {
    glyphDeltaCache.clear();
  }
  glyphDeltaCache.set(key, result);
  return result;
}

function sampleTextContour(el: HTMLElement): TextSample[] {
  const elRect = el.getBoundingClientRect();
  const theta = getElementTotalRotationRad(el);
  const sinTheta = Math.sin(theta);
  const halfW = elRect.width / 2;
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();

  type RawGlyph = {
    x: number;
    unrotatedTop: number;
    rectHeight: number;
    yOffset: number;
  };
  const glyphs: RawGlyph[] = [];
  let minUnrotatedTop = Infinity;
  let refLineHeight = 22;

  let node: Node | null = walker.nextNode();
  while (node) {
    const txt = node.textContent || "";
    const parentEl = node.parentElement;
    const isBadgeSpan =
      parentEl && parentEl !== el && getComputedStyle(parentEl).borderTopWidth !== "0px";

    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      if (!isBadgeSpan && /^\s$/.test(ch)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;

      const cxRel = rect.left + rect.width / 2 - elRect.left;
      const unrotatedTop = rect.top - (cxRel - halfW) * sinTheta;
      if (
        minUnrotatedTop !== Infinity &&
        unrotatedTop > minUnrotatedTop + Math.max(18, refLineHeight * 0.9)
      ) {
        continue;
      }

      let yOff = rect.top - elRect.top;
      if (isBadgeSpan && parentEl) {
        yOff = parentEl.getBoundingClientRect().top - elRect.top;
      } else {
        const fontEl = parentEl || el;
        const fontsLoaded =
          typeof document !== "undefined" ? document.fonts?.status === "loaded" : true;
        const capDelta = measureLowercaseCapDelta(fontEl, ch, fontsLoaded);
        if (capDelta !== null) {
          yOff += rect.height * 0.12 + capDelta;
        } else if (/[A-Z0-9bdfhklt~+]/.test(ch)) {
          yOff += rect.height * 0.12;
        } else {
          yOff += rect.height * 0.25;
        }
      }

      if (unrotatedTop < minUnrotatedTop) {
        minUnrotatedTop = unrotatedTop;
        refLineHeight = rect.height;
      }

      glyphs.push({
        x: cxRel,
        unrotatedTop,
        rectHeight: rect.height,
        yOffset: yOff,
      });
    }
    node = walker.nextNode();
  }

  if (glyphs.length === 0) return [];

  // Keep only the top visual line so multi-line text never drops Mini Riki into lower lines
  const lineCutoff = minUnrotatedTop + Math.max(10, refLineHeight * 0.58);
  const topLine = glyphs
    .filter((g) => g.unrotatedTop <= lineCutoff)
    .map((g) => ({ x: g.x, yOffset: g.yOffset }));

  topLine.sort((a, b) => a.x - b.x);
  return topLine;
}

function interpolateTextContourY(samples: TextSample[], x: number): number | null {
  if (samples.length === 0) return null;
  if (x <= samples[0].x) return samples[0].yOffset;
  if (x >= samples[samples.length - 1].x) return samples[samples.length - 1].yOffset;

  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i];
    const b = samples[i + 1];
    if (x >= a.x && x <= b.x) {
      const span = b.x - a.x;
      const t = span > 0.5 ? (x - a.x) / span : 0;
      return a.yOffset + (b.yOffset - a.yOffset) * t;
    }
  }
  return samples[0].yOffset;
}

export function clampXToViewport(x: number, viewportWidth: number): number {
  const margin = viewportWidth < 640 ? 22 : 28;
  return Math.max(margin, Math.min(Math.max(margin, viewportWidth - margin), x));
}

export function clampWallXToViewport(x: number, viewportWidth: number): number {
  const margin = 8;
  return Math.max(margin, Math.min(Math.max(margin, viewportWidth - margin), x));
}

export function getRotatedRectGeometry(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  const w0 = el.offsetWidth || r.width;
  const h0 = el.offsetHeight || r.height;
  const theta = getElementTotalRotationRad(el);
  const cx = r.left + r.width / 2;
  const cy = r.top + window.scrollY + r.height / 2;
  return { r, w0, h0, theta, cx, cy };
}

export function getCardCornerTop(
  el: HTMLElement,
  side: "left" | "right",
  viewportWidth: number
): { x: number; y: number } {
  const { w0, h0, theta, cx, cy } = getRotatedRectGeometry(el);
  const lx = side === "right" ? Math.max(0, w0 / 2 - 2) : -Math.max(0, w0 / 2 - 2);
  const ly = -h0 / 2;
  const x = cx + lx * Math.cos(theta) - ly * Math.sin(theta);
  const y = cy + lx * Math.sin(theta) + ly * Math.cos(theta);
  return { x: clampWallXToViewport(x, viewportWidth), y };
}

export function getCardWallX(
  el: HTMLElement,
  side: "left" | "right",
  viewportWidth: number,
  atDocY?: number
): number {
  const { w0, theta, cx, cy } = getRotatedRectGeometry(el);
  const lx = side === "right" ? w0 / 2 : -w0 / 2;

  let borderX: number;
  if (atDocY !== undefined && Math.abs(theta) > 0.0005) {
    const sampleY = atDocY - 30;
    const ly = (sampleY - cy - lx * Math.sin(theta)) / Math.cos(theta);
    borderX = cx + lx * Math.cos(theta) - ly * Math.sin(theta);
  } else {
    borderX = side === "right" ? cx + w0 / 2 : cx - w0 / 2;
  }

  const charScale = viewportWidth < 640 ? 0.84 : 1;
  const style = getComputedStyle(el);
  const rawBorderW = parseFloat(
    side === "right" ? style.borderRightWidth : style.borderLeftWidth
  );
  const borderW = Number.isFinite(rawBorderW) ? rawBorderW : 3.5;
  const hugOffset =
    borderW > 0 ? 9.0 * charScale - Math.min(4, borderW) * 0.5 : 5.5 * charScale;
  const rawX = side === "right" ? borderX + hugOffset : borderX - hugOffset;
  return clampWallXToViewport(rawX, viewportWidth);
}

export function getEdgeJumpPoint(
  fromEl: HTMLElement,
  toX: number,
  viewportWidth: number
): number {
  const r = fromEl.getBoundingClientRect();
  const pad = Math.min(fromEl.dataset.inner === "true" ? 12 : 20, r.width * 0.14);
  const leftEdge = r.left + pad;
  const rightEdge = r.right - pad;
  if (toX < leftEdge) return clampXToViewport(leftEdge, viewportWidth);
  if (toX > rightEdge) return clampXToViewport(rightEdge, viewportWidth);
  return clampXToViewport(toX, viewportWidth);
}

export function getSideGutterX(viewportWidth: number, preferX: number): number {
  const gutterOffset = viewportWidth >= 920 ? 40 : 32;
  return preferX >= viewportWidth / 2
    ? viewportWidth - gutterOffset
    : gutterOffset;
}

export function getOuterCardRoot(el: HTMLElement | null): HTMLElement | null {
  if (!el || !el.isConnected) return null;
  if (el.dataset.inner === "true") {
    let cur = el.parentElement;
    while (cur && cur !== document.body) {
      if (cur.dataset.platform && cur.dataset.inner !== "true") {
        return cur;
      }
      cur = cur.parentElement;
    }
    return null;
  }
  if (el.querySelector('[data-platform][data-inner="true"]')) {
    return el;
  }
  return null;
}

export function isTextSurfaceElement(el: HTMLElement): boolean {
  return (
    el.dataset.textContour === "true" ||
    el.dataset.platform === "inner-text" ||
    el.dataset.platform === "hero-role" ||
    /^(H[1-4]|P|SPAN)$/.test(el.tagName)
  );
}

export function createSurfaceInspector(getViewport: () => { width: number; height: number }) {
  const contourCache = new WeakMap<
    HTMLElement,
    {
      width: number;
      height: number;
      theta: number;
      text: string;
      fontsLoaded: boolean;
      samples: TextSample[];
    }
  >();

  const getContourSamples = (el: HTMLElement): TextSample[] => {
    const r = el.getBoundingClientRect();
    const theta = getElementTotalRotationRad(el);
    const text = el.textContent ?? "";
    const fontsLoaded =
      typeof document !== "undefined" ? document.fonts?.status === "loaded" : true;
    let cached = contourCache.get(el);
    if (
      !cached ||
      Math.abs(cached.width - r.width) > 0.5 ||
      Math.abs(cached.height - r.height) > 0.5 ||
      Math.abs(cached.theta - theta) > 0.001 ||
      cached.text !== text ||
      cached.fontsLoaded !== fontsLoaded
    ) {
      cached = {
        width: r.width,
        height: r.height,
        theta,
        text,
        fontsLoaded,
        samples: sampleTextContour(el),
      };
      contourCache.set(el, cached);
    }
    return cached.samples;
  };

  const resolveMeasureTarget = (el: HTMLElement): HTMLElement => {
    if (el.dataset.platform === "hero-role") {
      const innerBadge = el.querySelector<HTMLElement>(".animate-brutal-rotate");
      if (innerBadge) return innerBadge;
    }
    return el;
  };

  const getTiltedOrWavySurfaceAtX = (
    el: HTMLElement,
    x: number
  ): { y: number; angleRad: number } => {
    const targetEl = resolveMeasureTarget(el);
    const { r, w0, h0, theta, cx, cy } = getRotatedRectGeometry(targetEl);
    const angleRad = theta;

    if (el.dataset.textContour === "true") {
      const samples = getContourSamples(targetEl);
      const xRel = x - r.left;
      const y0 = interpolateTextContourY(samples, xRel);
      const yL = interpolateTextContourY(samples, xRel - 6);
      const yR = interpolateTextContourY(samples, xRel + 6);
      if (y0 !== null) {
        // y0 is already measured relative to r.top in rotated screen coordinates, so avoid double-adding theta
        const visualSlope =
          yL !== null && yR !== null ? Math.atan2(yR - yL, 12) : angleRad;
        const clampedTilt = Math.max(-0.22, Math.min(0.22, visualSlope * 0.7));
        return {
          y: r.top + window.scrollY + y0,
          angleRad: clampedTilt,
        };
      }
    }

    let baseSurfaceY: number;
    if (Math.abs(theta) > 0.0005) {
      const clampedX = Math.max(r.left + 4, Math.min(r.right - 4, x));
      baseSurfaceY =
        cy -
        (h0 / 2) / Math.cos(theta) +
        (clampedX - cx) * Math.tan(theta) -
        Math.min(0, Math.sin(theta) * (w0 * 0.01));
    } else {
      const dxFromCenter = Math.max(-r.width / 2, Math.min(r.width / 2, x - cx));
      baseSurfaceY = r.top + window.scrollY + dxFromCenter * Math.sin(theta);
    }

    return { y: baseSurfaceY, angleRad };
  };

  const computeSurfaceLean = (
    el: HTMLElement,
    x: number,
    precomputedSamples?: TextSample[]
  ): "left" | "right" | "center" => {
    const targetEl = resolveMeasureTarget(el);
    const r = targetEl.getBoundingClientRect();
    let spanLeft = r.left;
    let spanRight = r.right;

    if (el.dataset.textContour === "true") {
      const samples = precomputedSamples ?? getContourSamples(targetEl);
      if (samples.length > 0) {
        spanLeft = r.left + samples[0].x;
        spanRight = r.left + samples[samples.length - 1].x;
      }
    }

    const spanW = Math.max(1, spanRight - spanLeft);
    const center = (spanLeft + spanRight) / 2;

    // Text elements visibly tilt left/right wherever stepped on (no flat deadzone); cards keep a narrow center dip
    if (isTextSurfaceElement(el) && !el.dataset.breakable) {
      return x < center ? "left" : "right";
    }

    const deadzone = spanW * 0.08;
    if (x < center - deadzone) return "left";
    if (x > center + deadzone) return "right";
    return "center";
  };

  const getClosestLandingPoint = (
    el: HTMLElement,
    fromX: number
  ): { x: number; y: number; lean: "left" | "right" | "center" } => {
    const { width } = getViewport();
    const targetEl = resolveMeasureTarget(el);
    const r = targetEl.getBoundingClientRect();
    const align = el.dataset.platformAlign;
    const pad = Math.min(el.dataset.inner === "true" ? 12 : 28, r.width * 0.16);
    let minElX = r.left + pad;
    let maxElX = Math.max(minElX, r.right - pad);
    let contourSamples: TextSample[] | undefined;

    if (el.dataset.textContour === "true") {
      contourSamples = getContourSamples(targetEl);
      if (contourSamples.length > 0) {
        const charMin = r.left + contourSamples[0].x + 2;
        const charMax = r.left + contourSamples[contourSamples.length - 1].x - 2;
        minElX = Math.max(minElX, charMin);
        maxElX =
          el.dataset.platform === "hero-iam"
            ? Math.max(minElX, Math.min(r.right - 2, charMax + 1))
            : Math.max(minElX, Math.min(maxElX, charMax));
      }
    }

    let targetX: number;
    if (align === "right-edge") {
      targetX = maxElX;
    } else if (align === "left-edge") {
      targetX = minElX;
    } else {
      targetX = Math.max(minElX, Math.min(maxElX, fromX));
    }

    const x = clampXToViewport(targetX, width);
    const lean = computeSurfaceLean(el, x, contourSamples);

    const surface = getTiltedOrWavySurfaceAtX(el, x);
    return { x, y: surface.y, lean };
  };

  const queryPlatforms = (): HTMLElement[] => {
    const { width: vpW } = getViewport();
    return Array.from(document.querySelectorAll<HTMLElement>("[data-platform]")).filter(
      (el) => {
        const r = el.getBoundingClientRect();
        if (r.width <= 24 || r.height <= 12) return false;
        if (r.right <= 8 || r.left >= vpW - 8) return false;
        const st = getComputedStyle(el);
        return st.display !== "none" && st.visibility !== "hidden" && st.opacity !== "0";
      }
    );
  };

  const findNextReachablePlatform = (
    dir: "down" | "up",
    currentEl: HTMLElement | null,
    docX: number,
    docY: number
  ): HTMLElement | null => {
    const { height } = getViewport();
    const platforms = queryPlatforms();
    if (platforms.length === 0) return null;

    const curTop =
      currentEl && currentEl.isConnected
        ? currentEl.getBoundingClientRect().top + window.scrollY
        : docY;

    const candidates = platforms.filter((el) => {
      if (el === currentEl) return false;
      const r = el.getBoundingClientRect();
      if (r.top < -240 || r.top > height + 240) return false;
      const t = r.top + window.scrollY;
      return dir === "down" ? t > curTop + 20 : t < curTop - 20;
    });

    if (candidates.length === 0) return null;

    const rootCur = getOuterCardRoot(currentEl);
    candidates.sort((a, b) => {
      const ta = a.getBoundingClientRect().top + window.scrollY;
      const tb = b.getBoundingClientRect().top + window.scrollY;
      const vertA = dir === "down" ? ta - curTop : curTop - ta;
      const vertB = dir === "down" ? tb - curTop : curTop - tb;
      const ptA = getClosestLandingPoint(a, docX);
      const ptB = getClosestLandingPoint(b, docX);
      const rootA = getOuterCardRoot(a);
      const rootB = getOuterCardRoot(b);
      const bonusA = rootCur && rootA === rootCur ? -24 : 0;
      const bonusB = rootCur && rootB === rootCur ? -24 : 0;
      const scoreA = vertA + Math.abs(ptA.x - docX) * 0.25 + bonusA;
      const scoreB = vertB + Math.abs(ptB.x - docX) * 0.25 + bonusB;
      return scoreA - scoreB;
    });

    return candidates[0];
  };

  const findBestVisiblePlatformNearX = (nearX: number): HTMLElement | null => {
    const { height } = getViewport();
    const platforms = queryPlatforms();
    const visible = platforms.filter((el) => {
      const r = el.getBoundingClientRect();
      return r.top >= 92 && r.top <= height - 48;
    });
    if (visible.length === 0) return null;
    const aimY = height * 0.44;
    return visible.reduce((best, el) => {
      const ptBest = getClosestLandingPoint(best, nearX);
      const ptEl = getClosestLandingPoint(el, nearX);
      const scoreBest =
        Math.abs(best.getBoundingClientRect().top - aimY) +
        Math.abs(ptBest.x - nearX) * 0.55;
      const scoreEl =
        Math.abs(el.getBoundingClientRect().top - aimY) +
        Math.abs(ptEl.x - nearX) * 0.55;
      return scoreEl < scoreBest ? el : best;
    }, visible[0]);
  };

  const findFooterElement = (): HTMLElement | null => {
    return document.querySelector<HTMLElement>('[data-breakable="true"]');
  };

  const queryDropLandableSurfaces = (
    ignoreContainers: (HTMLElement | null)[]
  ): HTMLElement[] => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>(
        "[data-platform], [data-drop-surface='true'], button, a[href], h1, h2, h3, h4, p, [role='button'], footer"
      )
    );
    return nodes.filter((el) => {
      if (el.getAttribute("aria-hidden") === "true") return false;
      if (ignoreContainers.includes(el)) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 28 || r.height < 14) return false;
      if (r.top + window.scrollY < 32) return false;
      const st = getComputedStyle(el);
      if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") {
        return false;
      }
      return true;
    });
  };

  const findTextLineCrossing = (
    el: HTMLElement,
    x: number,
    prevY: number,
    nextY: number,
    curY: number
  ): { surfaceY: number; area: number; lineRelY: number } | null => {
    const baseSurfaceY = getTiltedOrWavySurfaceAtX(el, x).y;
    const isContourText = el.dataset.textContour === "true";
    const isHeadline = /^H[1-4]$/.test(el.tagName) || Boolean(el.closest("h1, h2, h3, h4"));
    const yFactor = isHeadline ? 0.05 : 0.1;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const allRects: DOMRect[] = [];

    let node: Node | null = walker.nextNode();
    while (node) {
      const ownerSurface = node.parentElement?.closest<HTMLElement>(
        "[data-platform], [data-drop-surface='true'], button, a[href], [role='button']"
      );
      if (ownerSurface && ownerSurface !== el) {
        node = walker.nextNode();
        continue;
      }

      const txt = node.textContent ?? "";
      const firstIdx = txt.search(/\S/);
      if (firstIdx !== -1) {
        const lastIdx = txt.search(/\S\s*$/);
        range.setStart(node, firstIdx);
        range.setEnd(node, Math.max(firstIdx + 1, lastIdx + 1));
        const rects = range.getClientRects();
        for (let i = 0; i < rects.length; i++) {
          const lr = rects[i];
          if (lr.width >= 2 && lr.height >= 2) {
            allRects.push(lr);
          }
        }
      }
      node = walker.nextNode();
    }

    if (allRects.length === 0) return null;

    // Land strictly on the top visual line so multi-line headings/paragraphs never swallow Mini Riki into lower lines
    let minTop = Infinity;
    let topRefHeight = 20;
    for (const lr of allRects) {
      if (lr.top < minTop) {
        minTop = lr.top;
        topRefHeight = lr.height;
      }
    }
    const topLineCutoff = minTop + Math.max(8, topRefHeight * 0.35);

    let best: { surfaceY: number; area: number; lineRelY: number } | null = null;
    for (const lr of allRects) {
      if (lr.top > topLineCutoff) continue;
      if (x < lr.left + 2 || x > lr.right - 2) continue;
      const surfY = isContourText ? baseSurfaceY : lr.top + curY + lr.height * yFactor;
      if (prevY <= surfY + 12 && nextY >= surfY) {
        const area = lr.width * lr.height;
        if (
          !best ||
          surfY < best.surfaceY - 4 ||
          (Math.abs(surfY - best.surfaceY) <= 4 && area < best.area)
        ) {
          best = {
            surfaceY: surfY,
            area,
            lineRelY: isContourText ? 0 : surfY - baseSurfaceY,
          };
        }
      }
    }
    return best;
  };

  const findDropSurfaceCrossing = (
    x: number,
    prevY: number,
    nextY: number,
    ignoreContainers: (HTMLElement | null)[],
    priorityEl?: HTMLElement | null
  ): { el: HTMLElement; surfaceY: number; lineRelY: number } | null => {
    const curY = window.scrollY;
    if (priorityEl && priorityEl.isConnected) {
      const pr = priorityEl.getBoundingClientRect();
      if (x >= pr.left + 8 && x <= pr.right - 8) {
        const pSurfY = pr.top + curY;
        if (prevY <= pSurfY + 14 && nextY >= pSurfY) {
          return { el: priorityEl, surfaceY: pSurfY, lineRelY: 0 };
        }
      }
    }
    const surfaces = queryDropLandableSurfaces(ignoreContainers);
    const hits: { el: HTMLElement; surfaceY: number; area: number; lineRelY: number }[] = [];

    for (const el of surfaces) {
      const r = el.getBoundingClientRect();
      if (x < r.left + 4 || x > r.right - 4) continue;
      const elDocTop = r.top + curY;
      const elDocBot = r.bottom + curY;
      if (elDocBot < prevY - 16 || elDocTop > nextY + 24) continue;

      const isTextOnlySurface =
        el.dataset.textContour === "true" ||
        (!el.hasAttribute("data-platform") &&
          !el.hasAttribute("data-drop-surface") &&
          /^(H[1-4]|P)$/.test(el.tagName));

      if (isTextOnlySurface) {
        const textHit = findTextLineCrossing(el, x, prevY, nextY, curY);
        if (textHit) {
          hits.push({
            el,
            surfaceY: textHit.surfaceY,
            area: textHit.area,
            lineRelY: textHit.lineRelY,
          });
        }
      } else {
        const surfY = getTiltedOrWavySurfaceAtX(el, x).y;
        if (prevY <= surfY + 12 && nextY >= surfY) {
          hits.push({ el, surfaceY: surfY, area: r.width * r.height, lineRelY: 0 });
        }
      }
    }

    if (hits.length === 0) return null;
    hits.sort((a, b) => {
      if (Math.abs(a.surfaceY - b.surfaceY) > 12) return a.surfaceY - b.surfaceY;
      return a.area - b.area;
    });
    return { el: hits[0].el, surfaceY: hits[0].surfaceY, lineRelY: hits[0].lineRelY };
  };

  const findFirstPlatformBelowForGrab = (
    currentDocY: number,
    nearX: number
  ): HTMLElement | null => {
    const { width, height } = getViewport();
    const platforms = queryPlatforms();
    const below = platforms.filter((el) => {
      if (el.dataset.breakable === "true" || el.dataset.inner === "true") return false;
      const r = el.getBoundingClientRect();
      if (r.top < 70 || r.top > height - 30) return false;
      const topY = r.top + window.scrollY;
      return topY > currentDocY + 30;
    });
    if (below.length === 0) return null;
    below.sort((a, b) => {
      const ta = a.getBoundingClientRect().top;
      const tb = b.getBoundingClientRect().top;
      if (Math.abs(ta - tb) > 50) return ta - tb;
      const ea =
        nearX >= width / 2 ? a.getBoundingClientRect().right : a.getBoundingClientRect().left;
      const eb =
        nearX >= width / 2 ? b.getBoundingClientRect().right : b.getBoundingClientRect().left;
      return Math.abs(ea - nearX) - Math.abs(eb - nearX);
    });
    return below[0];
  };

  return {
    getContourSamples,
    getTiltedOrWavySurfaceAtX,
    computeSurfaceLean,
    getClosestLandingPoint,
    queryPlatforms,
    findNextReachablePlatform,
    findBestVisiblePlatformNearX,
    findFooterElement,
    findDropSurfaceCrossing,
    findFirstPlatformBelowForGrab,
  };
}
