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

function sampleTextContour(el: HTMLElement): TextSample[] {
  const elRect = el.getBoundingClientRect();
  const samples: TextSample[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lineLimitY = elRect.top + Math.max(38, elRect.height * 0.55);

  let node: Node | null = walker.nextNode();
  while (node) {
    const txt = node.textContent || "";
    const parentEl = node.parentElement;
    const isBadgeSpan =
      parentEl && parentEl !== el && getComputedStyle(parentEl).borderTopWidth !== "0px";

    for (let i = 0; i < txt.length; i++) {
      const ch = txt[i];
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      if (rect.top > lineLimitY) continue;

      const cxRel = rect.left + rect.width / 2 - elRect.left;
      let yOff = rect.top - elRect.top;

      if (isBadgeSpan && parentEl) {
        yOff = parentEl.getBoundingClientRect().top - elRect.top;
      } else if (ch === " ") {
        yOff += rect.height * 0.44;
      } else if (/[A-Z0-9bdfhklt~+]/.test(ch)) {
        yOff += rect.height * 0.21;
      } else {
        yOff += rect.height * 0.37;
      }

      samples.push({ x: cxRel, yOffset: yOff });
    }
    node = walker.nextNode();
  }

  samples.sort((a, b) => a.x - b.x);
  return samples;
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
  const gutterOffset = viewportWidth >= 1024 ? 26 : 18;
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

export function createSurfaceInspector(getViewport: () => { width: number; height: number }) {
  const contourCache = new WeakMap<HTMLElement, { width: number; samples: TextSample[] }>();

  const getContourSamples = (el: HTMLElement): TextSample[] => {
    const r = el.getBoundingClientRect();
    let cached = contourCache.get(el);
    if (!cached || Math.abs(cached.width - r.width) > 3) {
      cached = { width: r.width, samples: sampleTextContour(el) };
      contourCache.set(el, cached);
    }
    return cached.samples;
  };

  const getTiltedOrWavySurfaceAtX = (
    el: HTMLElement,
    x: number
  ): { y: number; angleRad: number } => {
    const { r, w0, h0, theta, cx, cy } = getRotatedRectGeometry(el);
    const angleRad = theta;

    let baseSurfaceY: number;
    if (Math.abs(theta) > 0.0005 && el.dataset.textContour !== "true") {
      const clampedX = Math.max(r.left + 4, Math.min(r.right - 4, x));
      baseSurfaceY =
        cy -
        (h0 / 2) / Math.cos(theta) +
        (clampedX - cx) * Math.tan(theta) -
        Math.min(0, Math.sin(theta) * (w0 * 0.01));
    } else {
      const dxFromCenter = Math.max(-r.width / 2, Math.min(r.width / 2, x - cx));
      baseSurfaceY = r.top + window.scrollY + r.height / 2 - r.height / 2 + dxFromCenter * Math.sin(theta);
    }

    if (el.dataset.textContour === "true") {
      const samples = getContourSamples(el);
      const xRel = x - r.left;
      const y0 = interpolateTextContourY(samples, xRel);
      const yL = interpolateTextContourY(samples, xRel - 6);
      const yR = interpolateTextContourY(samples, xRel + 6);
      if (y0 !== null) {
        const waveSlope =
          yL !== null && yR !== null ? Math.atan2(yR - yL, 12) * 0.7 : 0;
        return {
          y: baseSurfaceY + y0,
          angleRad: angleRad + waveSlope,
        };
      }
    }

    return { y: baseSurfaceY, angleRad };
  };

  const getClosestLandingPoint = (
    el: HTMLElement,
    fromX: number
  ): { x: number; y: number; lean: "left" | "right" | "center" } => {
    const { width } = getViewport();
    const r = el.getBoundingClientRect();
    const align = el.dataset.platformAlign;
    const pad = Math.min(el.dataset.inner === "true" ? 12 : 28, r.width * 0.16);
    let minElX = r.left + pad;
    let maxElX = Math.max(minElX, r.right - pad);

    if (el.dataset.textContour === "true") {
      const samples = getContourSamples(el);
      if (samples.length > 0) {
        const charMin = r.left + samples[0].x + 2;
        const charMax = r.left + samples[samples.length - 1].x - 2;
        minElX = Math.max(minElX, charMin);
        maxElX =
          el.dataset.platform === "hero-iam"
            ? Math.max(minElX, r.right - 7)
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
    const center = r.left + r.width / 2;
    let lean: "left" | "right" | "center" = "center";
    if (x < center - r.width * 0.12) lean = "left";
    else if (x > center + r.width * 0.12) lean = "right";

    const surface = getTiltedOrWavySurfaceAtX(el, x);
    return { x, y: surface.y, lean };
  };

  const queryPlatforms = (): HTMLElement[] => {
    return Array.from(document.querySelectorAll<HTMLElement>("[data-platform]")).filter(
      (el) => {
        const r = el.getBoundingClientRect();
        return r.width > 24 && r.height > 12;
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
    const isHeadline = /^H[1-4]$/.test(el.tagName) || Boolean(el.closest("h1, h2, h3, h4"));
    const yFactor = isHeadline ? 0.2 : 0.28;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    let best: { surfaceY: number; area: number; lineRelY: number } | null = null;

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
          if (lr.width < 2 || lr.height < 2) continue;
          if (x < lr.left + 2 || x > lr.right - 2) continue;
          const surfY = lr.top + curY + lr.height * yFactor;
          if (prevY <= surfY + 12 && nextY >= surfY) {
            const area = lr.width * lr.height;
            if (
              !best ||
              surfY < best.surfaceY - 4 ||
              (Math.abs(surfY - best.surfaceY) <= 4 && area < best.area)
            ) {
              best = { surfaceY: surfY, area, lineRelY: surfY - baseSurfaceY };
            }
          }
        }
      }
      node = walker.nextNode();
    }
    return best;
  };

  const findDropSurfaceCrossing = (
    x: number,
    prevY: number,
    nextY: number,
    ignoreContainers: (HTMLElement | null)[]
  ): { el: HTMLElement; surfaceY: number; lineRelY: number } | null => {
    const surfaces = queryDropLandableSurfaces(ignoreContainers);
    const hits: { el: HTMLElement; surfaceY: number; area: number; lineRelY: number }[] = [];
    const curY = window.scrollY;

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
      if (el.dataset.breakable === "true") return false;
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
    getClosestLandingPoint,
    queryPlatforms,
    findNextReachablePlatform,
    findBestVisiblePlatformNearX,
    findFooterElement,
    findDropSurfaceCrossing,
    findFirstPlatformBelowForGrab,
  };
}
