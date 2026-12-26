import * as THREE from "three";
import { buildCharacterRig, buildSpringPad, buildTetherRocket } from "./rig";
import { updateCharacterAndRocketPose } from "./poseSolver";
import { getTheme, subscribeTheme } from "../../theme";
import { playActionSound } from "../../helpers/soundFx";
import {
  clampWallXToViewport,
  clampXToViewport,
  createSurfaceInspector,
  getCardCornerTop,
  getCardWallX,
  getEdgeJumpPoint,
  getOuterCardRoot,
  getRotatedRectGeometry,
  getSideGutterX,
} from "./surfaceMath";
import {
  GRAVITY,
  MAX_AIR_STEER_SPEED,
  MAX_FALL_SPEED,
  MAX_JUMP_UP_Y,
  ROCKET_ASCENT_SPEED,
  ROPE_LENGTH,
  type CharacterBannerTone,
  type CharacterMode,
  type DragBridge,
  type IdleVariant,
  type Particle,
} from "./types";

type MountCharacterEngineParams = {
  container: HTMLDivElement;
  grabHandleEl: HTMLDivElement | null;
  bubbleEl: HTMLDivElement | null;
  dragBridgeRef: { current: DragBridge | null };
  bannerText?: string;
  bannerHeader?: string;
  bannerTone?: CharacterBannerTone;
  staticSit?: boolean;
  bannerOnlyOnInitialSit?: boolean;
};

export function mountCharacterEngine({
  container,
  grabHandleEl,
  bubbleEl,
  dragBridgeRef,
  bannerText,
  bannerHeader,
  bannerTone,
  staticSit = false,
  bannerOnlyOnInitialSit = false,
}: MountCharacterEngineParams): () => void {
  const prefersReducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (prefersReducedMotion) return () => {};

  let width = Math.round(document.documentElement.clientWidth || window.innerWidth);
  let height = Math.round(window.innerHeight);
  let renderWidth = width;
  let renderHeight = height;
  let viewTopDocY = window.scrollY;
  let isFixedOverlayMode = true;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(
    -width / 2,
    width / 2,
    height / 2,
    -height / 2,
    -500,
    500
  );
  camera.position.set(0, 0, 200);

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const ambient = new THREE.AmbientLight(0xffffff, 1.38);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
  keyLight.position.set(180, 260, 240);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x4f46e5, 0.5);
  rimLight.position.set(-160, 120, -80);
  scene.add(rimLight);

  const char = buildCharacterRig({ bannerText, bannerHeader, bannerTone });
  char.root.scale.setScalar(width < 640 ? 0.84 : 1);
  scene.add(char.root);

  const initialSitBannerMode = Boolean(bannerOnlyOnInitialSit && char.placard);
  let bannerScale = initialSitBannerMode ? 0 : char.placard ? 1 : 0;
  if (char.placard && initialSitBannerMode) {
    char.placard.setSideLayout(width >= 920);
    char.placard.group.visible = false;
    char.placard.group.scale.setScalar(0.001);
  }

  const tetherRocket = buildTetherRocket();
  scene.add(tetherRocket.group);

  const springPad = buildSpringPad();
  scene.add(springPad.group);

  let isDarkMode = getTheme() === "dark";
  const applyThemeLightingAndOutfit = (dark: boolean) => {
    isDarkMode = dark;
    if (dark) {
      ambient.intensity = 1.62;
      keyLight.intensity = 1.48;
      rimLight.color.setHex(0xa5b4fc);
      rimLight.intensity = 1.1;
      rimLight.position.set(-140, 140, 60);
    } else {
      ambient.intensity = 1.38;
      keyLight.intensity = 1.35;
      rimLight.color.setHex(0x4f46e5);
      rimLight.intensity = 0.5;
      rimLight.position.set(-160, 120, -80);
    }
    char.applyTheme(dark);
    tetherRocket.applyTheme(dark);
    springPad.applyTheme(dark);
  };
  applyThemeLightingAndOutfit(isDarkMode);
  const unsubTheme = subscribeTheme(() => {
    applyThemeLightingAndOutfit(getTheme() === "dark");
    renderer.render(scene, camera);
  });

  const surface = createSurfaceInspector(() => ({ width, height }));

  const particles: Particle[] = [];
  const spawnBurst = (
    originX: number,
    originY: number,
    colors: number[],
    count = 14,
    size = 4.5
  ) => {
    const palette = colors.map((c) => (isDarkMode && c === 0x18181b ? 0xedeae2 : c));
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshBasicMaterial({
          color: palette[i % palette.length],
          transparent: true,
          opacity: 1,
        })
      );
      scene.add(mesh);
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 130 + Math.random() * 210;
      particles.push({
        mesh,
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 120,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.3,
      });
    }
  };

  // State Machine
  let mode: CharacterMode = "IDLE";
  let idleVariant: IdleVariant = "BREATHE";
  let idleVariantTimer = 0;
  let idleExploreTimer = 0;
  let lastExploreDir: 1 | -1 = 1;
  let lastExploreEl: HTMLElement | null = null;

  let currentEl: HTMLElement | null = null;
  let currentLean: "left" | "right" | "center" = "right";
  let idleOffsetX = 0;
  let idleLineYOffset = 0;

  let queuedEl: HTMLElement | null = null;
  let queuedPoint = { x: 0, y: 0, lean: "right" as "left" | "right" | "center" };
  let queuedAction:
    | "JUMP"
    | "SPRING_JUMP"
    | "CLIMB_DOWN"
    | "WALL_SLIDE_DESCEND"
    | "WALL_CLIMB_TARGET"
    | "STACK_SWAT_DROP" = "JUMP";
  let willLedgeGrab = false;
  let isScaredJump = false;
  let willMissShortJump = false;
  let didTeeterOnThisSequence = false;

  let slicedBannerEl: HTMLElement | null = null;
  let sliceBottomY = 0;
  let brokenFooterEl: HTMLElement | null = null;
  let footerHealTimer = 0;
  let wallBentEl: HTMLElement | null = null;
  let activeWallSide: "left" | "right" = "right";
  let wallSlideEndY = 0;
  let wallClimbTopY = 0;
  let wallMountStartX = 0;
  let teeterSide: "left" | "right" = "right";
  let stackArenaDropEndY = 0;
  let stackDropDir = 1;
  let stackDropEl: HTMLElement | null = null;
  let landingSwatTimer = 0;
  let cachedStackArena: HTMLElement | null = null;
  let lastStackHitBurstAt = 0;
  let lastStompedBadgeEl: HTMLElement | null = null;
  let badgeStompTimer = 0;

  // Interactive Drag / Throw / Wall-Splat / Dizzy State
  let grabOffsetY = 26;
  let dragVx = 0;
  let dragSideDir = 1;
  const ptrSamples: { x: number; y: number; t: number }[] = [];
  let lastBurst = { vx: 0, vy: 0, speed: 0, t: 0 };
  let throwElapsed = 0;
  let isHardThrow = false;
  let wasWallSlammed = false;
  let wallSplatSide: "left" | "right" = "right";
  let wallReboundVx = 0;
  let wallReboundVy = 0;
  let awkwardPose: "L_RIGHT" | "L_LEFT" = "L_RIGHT";
  let dropStartDocY = 180;

  // Modal & Loader Climb Layering & Choreography State
  type CharacterLayer = "normal" | "behind" | "front" | "loader";
  let characterLayer: CharacterLayer = "normal";
  let activeModalEl: HTMLElement | null = null;
  let activeSidebarEl: HTMLElement | null = null;
  let activeSidebarThemeEl: HTMLElement | null = null;
  let modalTargetX = 0;
  let modalStartX = 0;
  let modalStartY = 0;
  let modalPeakY = 0;
  let modalClimbStartY = 0;
  let modalClimbEndY = 0;

  let loaderActive = false;
  let keepLoaderLayerDuringExitJump = false;
  let loaderCurrentIdx = 0;
  let loaderDir: 1 | -1 = 1;
  let loaderPauseTimer = 0;
  let loaderSteppedEl: HTMLElement | null = null;
  let loaderStepClearTimer = 0;
  let loaderHopStartX = 0;
  let loaderHopStartY = 0;
  let loaderHopEndX = 0;
  let loaderHopEndY = 0;
  let loaderHopPeakY = 0;

  const clearDotStep = () => {
    if (loaderSteppedEl) {
      delete loaderSteppedEl.dataset.charStepped;
      loaderSteppedEl = null;
    }
    loaderStepClearTimer = 0;
  };

  const setCharacterLayer = (next: CharacterLayer) => {
    if (characterLayer === next) return;
    characterLayer = next;
    container.style.zIndex =
      next === "loader"
        ? "62"
        : next === "behind"
          ? "50"
          : next === "front"
            ? "55"
            : "45";
    if (grabHandleEl) {
      grabHandleEl.style.zIndex =
        next === "loader"
          ? "63"
          : next === "behind"
            ? "48"
            : next === "front"
              ? "56"
              : "46";
    }
    if (bubbleEl) {
      bubbleEl.style.zIndex = next === "loader" ? "64" : next === "normal" ? "47" : "57";
    }
  };

  // Comic Speech Bubble State
  let bubbleText = "";
  let bubbleTimer = 0;
  let bubbleTone: "yellow" | "pink" | "cyan" = "yellow";
  let lastBubbleRenderKey = "";
  let teeterRecoverySpoken = false;
  const setBubble = (
    text: string,
    duration = 1.2,
    tone: "yellow" | "pink" | "cyan" = "yellow"
  ) => {
    bubbleText = text;
    bubbleTimer = duration;
    bubbleTone = tone;
  };
  const maybeSpeakLongFallBubble = (minDrop = 130, minVy = 320, duration = 0.6) => {
    if (
      docY - dropStartDocY >= minDrop &&
      vy >= minVy &&
      (bubbleTimer <= 0.08 || bubbleText === "WOAH!")
    ) {
      setBubble("WOAHHHH!!", duration, "cyan");
    }
  };

  let docX = width * 0.6;
  let docY = 180;
  let vx = 0;
  let vy = 0;
  let facingYaw = 0.25;
  let targetYaw = 0.25;
  let surfaceTiltZ = 0;

  let edgeTargetX = docX;
  let walkSpeed = 190;
  let stateTimer = 0;
  let stateDuration = 0.2;
  let jumpDuration = 0.45;
  let jumpElapsed = 0;
  let hangAnchorY = 0;
  let ledgeTopY = 0;
  let slippedFromEl: HTMLElement | null = null;
  let squash = 0;

  // 3D Spring Pad State
  let springVisibleTimer = 0;
  let springDocX = 0;
  let springDocY = 0;
  let springSquishY = 1;
  let springWobbleTimer = 0;

  // Tether Rocket State
  let rocketDetached = false;
  let rocketDocX = 0;
  let rocketDocY = 0;
  let rocketAnchorX = 0;
  let rocketAnchorY = 0;
  let ropeSwingAngle = 0;

  // Side Gutter Catch-up State
  let gutterTargetX = 24;
  let gutterDirection: "down" | "up" = "down";
  let leftBehindTimer = 0;

  let lastScrollY = window.scrollY;
  let lastHopScrollY = window.scrollY;
  let smoothVelocity = 0;

  const getMaxJumpReachX = () => Math.min(220, Math.max(145, width * 0.31));

  const clearLean = (el: HTMLElement | null) => {
    if (el) delete el.dataset.rikiLean;
  };

  const applyLean = (el: HTMLElement | null, lean: "left" | "right" | "center") => {
    if (el && el.dataset.modalCard !== "true") {
      el.dataset.rikiWeighted = "true";
      el.dataset.rikiLean = lean;
    }
  };

  const clearWallBend = () => {
    if (wallBentEl) {
      delete wallBentEl.dataset.wallBend;
      wallBentEl = null;
    }
  };

  const triggerFooterCrack = (el: HTMLElement) => {
    el.dataset.broken = "true";
    brokenFooterEl = el;
    footerHealTimer = 2.4;
    spawnBurst(docX, docY + 12, [0x18181b, 0xffe066, 0x4f46e5, 0xe6e2df], 18, 6);
    playActionSound("crack");
  };

  const handleSideWallImpact = (side: "left" | "right") => {
    const impactSpeed = Math.abs(vx);
    const isLeft = side === "left";
    docX = isLeft ? 16 : width - 16;
    if (impactSpeed >= 220) {
      wallSplatSide = side;
      wallReboundVx =
        (isLeft ? 1 : -1) * Math.max(300, Math.min(720, impactSpeed * 0.58));
      wallReboundVy = Math.min(180, Math.max(-240, vy * 0.42 - 90));
      wasWallSlammed = true;
      stateTimer = 0;
      stateDuration = 0.18;
      targetYaw = (isLeft ? -1 : 1) * Math.PI * 0.5;
      spawnBurst(docX, docY - 24, [0xffe066, 0x4f46e5, 0x18181b, 0xa5d8ff], 18, 5);
      setBubble(Math.random() < 0.5 ? "BRAAAK!!" : "BUKK!!", 0.75, "pink");
      playActionSound("wall");
      mode = "WALL_SPLAT";
    } else {
      if (impactSpeed >= 75) {
        playActionSound("wall", Math.min(0.85, impactSpeed / 260));
      }
      vx = (isLeft ? 1 : -1) * impactSpeed * 0.65;
    }
  };

  const applyWallBend = (el: HTMLElement | null, side: "left" | "right") => {
    clearWallBend();
    if (el) {
      el.dataset.wallBend = side;
      wallBentEl = el;
    }
  };

  const findProjectBadgeFor = (el: HTMLElement | null): HTMLElement | null => {
    if (!el || el.dataset.platform !== "project-card") return null;
    return (
      el.parentElement?.querySelector<HTMLElement>('[data-platform="users-badge"]') ??
      null
    );
  };

  const jumpOntoUsersBadge = (badgeEl: HTMLElement) => {
    const br = badgeEl.getBoundingClientRect();
    if (br.width < 24 || br.top < 88 || br.bottom > height - 24) return false;
    lastStompedBadgeEl = badgeEl;
    badgeStompTimer = 0;
    idleExploreTimer = 0;
    idleLineYOffset = 0;
    clearLean(currentEl);
    queuedEl = badgeEl;
    queuedPoint = surface.getClosestLandingPoint(badgeEl, br.left + br.width * 0.5);
    queuedAction = "JUMP";
    willLedgeGrab = false;
    willMissShortJump = false;
    isScaredJump = false;
    launchProjectileJump(queuedPoint.x, queuedPoint.y, false, false);
    setBubble(Math.random() < 0.5 ? "HAP!!" : "BOING!", 0.75, "yellow");
    return true;
  };

  const pickAwkwardL = (): "L_RIGHT" | "L_LEFT" => {
    if (docX < width * 0.25) return "L_RIGHT";
    if (docX > width * 0.75) return "L_LEFT";
    return Math.random() < 0.5 ? "L_RIGHT" : "L_LEFT";
  };

  const getIdleRestVariant = (el: HTMLElement | null): IdleVariant =>
    el?.dataset.platform === "hero-iam" ||
    el?.dataset.modalCard === "true" ||
    el?.dataset.sidebarThemeCard === "true"
      ? "SIT_EDGE"
      : "BREATHE";

  const getIdleRestYaw = (el: HTMLElement | null): number =>
    el?.dataset.platform === "hero-iam" ||
    el?.dataset.modalCard === "true" ||
    el?.dataset.sidebarThemeCard === "true"
      ? 0.72
      : 0.18;

  const startModalClimb = (modalEl: HTMLElement) => {
    const scrollNow = window.scrollY;
    activeModalEl = modalEl;
    clearLean(currentEl);
    clearWallBend();
    springVisibleTimer = 0;
    rocketDetached = false;
    slicedBannerEl = null;
    stackDropEl = null;
    willLedgeGrab = false;
    willMissShortJump = false;
    isScaredJump = false;
    idleExploreTimer = 0;
    idleLineYOffset = 0;
    queuedAction = "JUMP";
    queuedEl = modalEl;
    currentEl = null;

    const mr = modalEl.getBoundingClientRect();
    const safeLeft = Math.max(24, mr.left + 32);
    const safeRight = Math.max(safeLeft + 24, mr.right - 96);
    modalTargetX = Math.max(safeLeft, Math.min(safeRight, mr.left + mr.width * 0.26));
    modalStartX = Math.max(20, Math.min(width - 20, docX));
    modalStartY = Math.max(scrollNow + 40, Math.min(scrollNow + height - 20, docY));
    docX = modalStartX;
    docY = modalStartY;

    const modalTopDocY = mr.top + scrollNow;
    const climbDepth = Math.min(115, Math.max(82, mr.height * 0.28));
    modalClimbStartY = Math.min(mr.bottom + scrollNow - 24, modalTopDocY + climbDepth);
    modalClimbEndY = modalTopDocY + 48;
    modalPeakY = Math.max(scrollNow + 44, Math.min(modalStartY, modalClimbStartY) - 48);

    setCharacterLayer("behind");
    vx = 0;
    vy = 0;
    surfaceTiltZ = 0;
    stateTimer = 0;
    stateDuration = 0.42;
    targetYaw = modalTargetX >= modalStartX ? 0.65 : -0.65;
    mode = "MODAL_JUMP_BEHIND";
    setBubble("UP!!", 0.9, "cyan");
  };

  const isBusyForOverlayClimb = (m: CharacterMode): boolean =>
    m === "DRAGGED" ||
    m === "THROWN" ||
    m === "WALL_SPLAT" ||
    m === "DIZZY_STUNNED" ||
    m === "AWKWARD_LANDING" ||
    m === "CRASH_RECOVERY" ||
    m === "STUMBLE_RECOVER" ||
    m === "FALL_GRAVITY" ||
    m === "GUTTER_FREEFALL" ||
    m === "SLICE_DROP_THROUGH" ||
    m === "SLICE_STRIKE" ||
    m === "LEDGE_GRAB" ||
    m === "SLIP_LEDGE_GRAB" ||
    m === "LEDGE_PULL_UP" ||
    m === "CLIMB_DOWN_HANG" ||
    m === "WALL_MOUNT_DOWN" ||
    m === "WALL_SLIDE_DOWN" ||
    m === "WALL_HOLD_PEEK" ||
    m === "WALL_CLIMB_UP" ||
    m === "ROCKET_TETHER_ASCENT" ||
    m === "ROCKET_SWING_LAUNCH" ||
    m === "MODAL_JUMP_BEHIND" ||
    m === "MODAL_CLIMB_BEHIND" ||
    m === "SIDEBAR_CLIMB_LEFT" ||
    m === "SIDEBAR_HOP_THEME" ||
    m === "SIDEBAR_WALK_THEME";

  const startSidebarClimb = (sidebarEl: HTMLElement) => {
    const scrollNow = window.scrollY;
    activeSidebarEl = sidebarEl;
    activeSidebarThemeEl =
      sidebarEl.querySelector<HTMLElement>('[data-sidebar-theme-card="true"]') ??
      sidebarEl;
    clearLean(currentEl);
    clearWallBend();
    springVisibleTimer = 0;
    rocketDetached = false;
    slicedBannerEl = null;
    stackDropEl = null;
    willLedgeGrab = false;
    willMissShortJump = false;
    isScaredJump = false;
    idleExploreTimer = 0;
    idleLineYOffset = 0;
    queuedAction = "JUMP";
    queuedEl = activeSidebarThemeEl;
    currentEl = null;

    const sr = sidebarEl.getBoundingClientRect();
    const tr = activeSidebarThemeEl.getBoundingClientRect();
    modalStartX = Math.max(20, Math.min(width - 20, docX));
    modalStartY = Math.max(scrollNow + 40, Math.min(scrollNow + height - 20, docY));
    docX = modalStartX;
    docY = modalStartY;

    // Account for border-l-4 (included in getBoundingClientRect().left) + -10px hard shadow
    const SIDEBAR_SHADOW_LEFT = 10;
    const sidebarOuterLeftX = Math.max(14, sr.left - SIDEBAR_SHADOW_LEFT - 5);
    modalTargetX = sidebarOuterLeftX;
    modalClimbStartY = Math.min(
      scrollNow + height - 24,
      tr.top + scrollNow + Math.max(76, tr.height + 34)
    );
    modalClimbEndY = tr.top + scrollNow + 6;
    modalPeakY = Math.max(scrollNow + 44, Math.min(modalStartY, modalClimbStartY) - 44);

    setCharacterLayer("behind");
    vx = 0;
    vy = 0;
    surfaceTiltZ = 0;
    stateTimer = 0;
    stateDuration = 1.25;
    targetYaw = Math.PI * 0.52;
    mode = "SIDEBAR_CLIMB_LEFT";
    setBubble("UP!!", 0.85, "cyan");
  };

  const findInteriorSiblingStep = (el: HTMLElement): HTMLElement | null => {
    const root = getOuterCardRoot(el);
    if (!root) return null;

    const curTop = el.getBoundingClientRect().top + window.scrollY;
    const pool = Array.from(
      new Set<HTMLElement>([
        root,
        ...Array.from(root.querySelectorAll<HTMLElement>("[data-platform]")),
      ])
    ).filter((cand) => {
      if (cand === el || !cand.isConnected) return false;
      const r = cand.getBoundingClientRect();
      if (r.width <= 24 || r.height <= 12) return false;
      if (r.top < 92 || r.top > height - 56) return false;
      const candTop = r.top + window.scrollY;
      const pt = surface.getClosestLandingPoint(cand, docX);
      return Math.abs(candTop - curTop) >= 16 || Math.abs(pt.x - docX) >= 60;
    });

    if (pool.length === 0) return null;

    const pickDirectional = (dir: 1 | -1) => {
      const dirCands = pool.filter((cand) => {
        const ct = cand.getBoundingClientRect().top + window.scrollY;
        return dir === 1 ? ct > curTop + 14 : ct < curTop - 14;
      });
      const nonLoop = dirCands.filter((c) => c !== lastExploreEl);
      const list = nonLoop.length > 0 ? nonLoop : dirCands;
      if (list.length === 0) return null;
      list.sort((a, b) => {
        const ta = a.getBoundingClientRect().top + window.scrollY;
        const tb = b.getBoundingClientRect().top + window.scrollY;
        const ptA = surface.getClosestLandingPoint(a, docX);
        const ptB = surface.getClosestLandingPoint(b, docX);
        const sa = Math.abs(ta - curTop) + Math.abs(ptA.x - docX) * 0.25;
        const sb = Math.abs(tb - curTop) + Math.abs(ptB.x - docX) * 0.25;
        return sa - sb;
      });
      return list[0];
    };

    const direct = pickDirectional(lastExploreDir);
    if (direct) return direct;

    lastExploreDir = lastExploreDir === 1 ? -1 : 1;
    const flipped = pickDirectional(lastExploreDir);
    if (flipped) return flipped;

    const sameRow = pool.filter((c) => c !== lastExploreEl);
    return sameRow[0] ?? pool[0];
  };

  const initOnHero = () => {
    idleExploreTimer = 0;
    const platforms = surface.queryPlatforms();
    if (staticSit) {
      const startEl =
        platforms.find(
          (el) =>
            el.dataset.platform === "letter-gate-card" ||
            el.dataset.platform === "not-found-card"
        ) ?? platforms[0];
      if (startEl) {
        const r = startEl.getBoundingClientRect();
        const sitX = Math.max(
          r.left + 28,
          Math.min(r.right - 72, r.left + Math.min(86, r.width * 0.24))
        );
        currentEl = startEl;
        docX = sitX;
        docY = surface.getTiltedOrWavySurfaceAtX(startEl, sitX).y;
        idleOffsetX = Math.max(24, docX - r.left);
        mode = "IDLE";
        idleVariant = "SIT_EDGE";
        facingYaw = 0.35;
        targetYaw = 0.35;
        surfaceTiltZ = 0;
      }
      return;
    }

    const startEl =
      platforms.find((el) => el.dataset.platform === "hero-iam") ??
      platforms.find((el) => el.dataset.platform === "hero-role") ??
      platforms[0];
    if (startEl) {
      const r = startEl.getBoundingClientRect();
      const pt = surface.getClosestLandingPoint(startEl, r.right);
      currentEl = startEl;
      currentLean = pt.lean;
      docX = pt.x;
      docY = pt.y;
      idleOffsetX = Math.max(8, Math.min(r.width - 4, docX - r.left));
      applyLean(startEl, pt.lean);
      if (startEl.dataset.platform === "hero-iam") {
        mode = "IDLE";
        idleVariant = "SIT_EDGE";
        facingYaw = 0.72;
        targetYaw = 0.72;
      }
    }
  };
  initOnHero();

  const startGutterEscape = (targetEl: HTMLElement, direction: "down" | "up") => {
    idleExploreTimer = 0;
    idleLineYOffset = 0;
    willMissShortJump = false;
    didTeeterOnThisSequence = false;
    wasWallSlammed = false;
    isHardThrow = false;
    queuedEl = targetEl;
    queuedPoint = surface.getClosestLandingPoint(targetEl, docX);
    gutterDirection = direction;
    gutterTargetX = getSideGutterX(width, docX);
    const curY = window.scrollY;

    if (currentEl && currentEl.isConnected) {
      const cr = currentEl.getBoundingClientRect();
      const isCurrentOffscreen = cr.bottom < 0 || cr.top > height;
      if (isCurrentOffscreen) {
        clearLean(currentEl);
        currentEl = null;
        docX = gutterTargetX;
        if (direction === "up") {
          docY = Math.min(docY, curY + height + 90);
          vy = 0;
          rocketDetached = false;
          rocketAnchorX = gutterTargetX;
          rocketAnchorY = docY - ROPE_LENGTH - 50;
          mode = "ROCKET_TETHER_ASCENT";
        } else {
          docY = Math.max(docY, curY - 90);
          dropStartDocY = docY;
          vy = 90;
          vx = 0;
          mode = "GUTTER_FREEFALL";
          setBubble("WOAHHHH!!", 1.3, "cyan");
        }
        return;
      }

      edgeTargetX =
        gutterTargetX > width / 2
          ? clampXToViewport(cr.right - 16, width)
          : clampXToViewport(cr.left + 16, width);
      clearLean(currentEl);
      walkSpeed = 290;
      targetYaw = edgeTargetX >= docX ? 1.25 : -1.25;
      mode = "RUN_TO_GUTTER";
    } else {
      docX = gutterTargetX;
      if (direction === "up") {
        docY = Math.min(docY, curY + height + 90);
        rocketDetached = false;
        rocketAnchorX = gutterTargetX;
        rocketAnchorY = docY - ROPE_LENGTH - 50;
        mode = "ROCKET_TETHER_ASCENT";
      } else {
        docY = Math.max(docY, curY - 90);
        dropStartDocY = docY;
        vy = 90;
        vx = 0;
        mode = "GUTTER_FREEFALL";
        setBubble("WOAHHHH!!", 1.3, "cyan");
      }
    }
  };

  const launchProjectileJump = (
    targetX: number,
    targetY: number,
    isSpringBoost = false,
    onWallGrab = false
  ) => {
    dropStartDocY = docY;
    const rawDx = targetX - docX;
    const maxDx = isSpringBoost ? Math.min(540, width * 0.72) : getMaxJumpReachX();
    const clampedDx = Math.max(-maxDx, Math.min(maxDx, rawDx));
    const aimOffsetY = !onWallGrab && willLedgeGrab ? 48 : 0;
    const dy = targetY + aimOffsetY - docY;
    const dist = Math.hypot(clampedDx, dy);

    jumpDuration = isSpringBoost
      ? Math.max(0.48, Math.min(0.84, dist / 580 + 0.25))
      : Math.max(0.35, Math.min(0.68, dist / 460 + 0.22));
    jumpElapsed = 0;
    vx = clampedDx / jumpDuration;
    vy = (dy - 0.5 * GRAVITY * jumpDuration * jumpDuration) / jumpDuration;

    targetYaw = clampedDx >= 0 ? 0.65 : -0.65;
    mode = "JUMP_PHYSICS";
    lastHopScrollY = window.scrollY;
    if (!onWallGrab && dy >= 130) {
      setBubble("WOAHHHH!!", Math.max(1.0, jumpDuration + 0.25), "cyan");
    }
  };

  const startWallMountDown = (el: HTMLElement) => {
    const geom = getRotatedRectGeometry(el);
    activeWallSide = docX >= geom.cx ? "right" : "left";
    applyWallBend(el, activeWallSide);
    const corner = getCardCornerTop(el, activeWallSide, width);
    wallMountStartX = docX;
    const wallBottomY =
      geom.cy +
      (geom.h0 / 2) * Math.cos(geom.theta) +
      (activeWallSide === "right" ? geom.w0 / 2 : -geom.w0 / 2) * Math.sin(geom.theta);
    wallSlideEndY = Math.min(
      wallBottomY - 8,
      Math.max(corner.y + 68, corner.y + Math.min(geom.h0 * 0.56, 118))
    );
    stateTimer = 0;
    stateDuration = 0.34;
    mode = "WALL_MOUNT_DOWN";
    targetYaw = activeWallSide === "right" ? -Math.PI * 0.52 : Math.PI * 0.52;
  };

  const startStackSwatDrop = (el: HTMLElement) => {
    const ar = el.getBoundingClientRect();
    clearLean(el);
    stackDropEl = el;
    const rawEndY =
      queuedEl && queuedPoint.y < ar.bottom + window.scrollY - 35
        ? Math.max(ar.top + window.scrollY + 170, queuedPoint.y - 18)
        : ar.bottom + window.scrollY - 12;
    stackArenaDropEndY = Math.min(ar.bottom + window.scrollY - 10, rawEndY);
    stackDropDir = queuedPoint.x >= docX ? 1 : -1;
    dropStartDocY = docY;
    vx = stackDropDir * 115;
    vy = -110;
    targetYaw = stackDropDir * 0.55;
    mode = "STACK_SWAT_DROP";
    lastHopScrollY = window.scrollY;
    if (stackArenaDropEndY - docY >= 130) {
      setBubble("WOAHHHH!!", 1.1, "cyan");
    }
  };

  const executePostEdgeAction = () => {
    clearLean(currentEl);
    if (queuedAction === "STACK_SWAT_DROP" && currentEl && currentEl.isConnected) {
      startStackSwatDrop(currentEl);
    } else if (queuedAction === "SPRING_JUMP") {
      springDocX = docX;
      springDocY = docY;
      springVisibleTimer = 0.85;
      springSquishY = 1;
      mode = "SPRING_COMPRESS";
      stateTimer = 0;
      stateDuration = 0.24;
      targetYaw = queuedPoint.x >= docX ? 0.55 : -0.55;
    } else if (queuedAction === "WALL_SLIDE_DESCEND" && currentEl && currentEl.isConnected) {
      startWallMountDown(currentEl);
    } else if (isScaredJump) {
      mode = "FEAR_PEEK";
      stateTimer = 0;
      stateDuration = 0.34;
      targetYaw = queuedPoint.x >= docX ? 0.5 : -0.5;
    } else if (queuedAction === "CLIMB_DOWN") {
      mode = "CLIMB_DOWN_HANG";
      stateTimer = 0;
      stateDuration = 0.72;
      hangAnchorY = docY;
      targetYaw = Math.PI;
    } else {
      mode = "ANTICIPATION";
      stateTimer = 0;
      stateDuration = 0.16;
      targetYaw = queuedPoint.x >= docX ? 0.6 : -0.6;
    }
  };

  const beginSequenceTo = (targetEl: HTMLElement) => {
    if (!targetEl || !targetEl.isConnected) return;
    idleExploreTimer = 0;
    if (currentEl && currentEl.isConnected) {
      lastExploreEl = currentEl;
    }
    idleLineYOffset = 0;
    willMissShortJump = false;
    didTeeterOnThisSequence = false;
    queuedEl = targetEl;
    queuedPoint = surface.getClosestLandingPoint(targetEl, docX);

    const isCurrentSliceable = currentEl?.dataset.sliceable === "true";
    const isCurrentStackArena = currentEl?.dataset.platform === "stack-arena";
    const curRect = currentEl?.getBoundingClientRect();
    const tgtRect = targetEl.getBoundingClientRect();
    const dy = queuedPoint.y - docY;

    const isCurrentFarOff = curRect
      ? curRect.top > height * 1.15 || curRect.bottom < -height * 0.25
      : false;
    if (Math.abs(dy) > Math.max(height * 0.72, 500) || isCurrentFarOff) {
      startGutterEscape(targetEl, dy < 0 ? "up" : "down");
      return;
    }

    if (isCurrentSliceable && dy > 25) {
      clearLean(currentEl);
      edgeTargetX = width / 2;
      walkSpeed = 295;
      targetYaw = edgeTargetX >= docX ? 1.25 : -1.25;
      mode = "SLICE_RUN";
      return;
    }

    const rawEdgeX =
      currentEl && currentEl.isConnected
        ? getEdgeJumpPoint(currentEl, queuedPoint.x, width)
        : docX;

    const jumpDx = Math.abs(queuedPoint.x - rawEdgeX);
    const needsSpringUp = dy < -MAX_JUMP_UP_Y;
    const needsSpringWide = jumpDx > getMaxJumpReachX() + 25;
    const isInnerMove =
      currentEl?.dataset.inner === "true" || targetEl.dataset.inner === "true";

    if (isCurrentStackArena && dy > 35 && Math.random() < 0.72) {
      queuedAction = "STACK_SWAT_DROP";
      willLedgeGrab = false;
    } else if (
      !isInnerMove &&
      needsSpringUp &&
      tgtRect.height >= 95 &&
      jumpDx <= getMaxJumpReachX() + 20 &&
      Math.random() < 0.55
    ) {
      queuedAction = "WALL_CLIMB_TARGET";
      willLedgeGrab = false;
    } else if (needsSpringUp || needsSpringWide) {
      queuedAction = "SPRING_JUMP";
      willLedgeGrab = false;
    } else if (
      !isInnerMove &&
      dy > 48 &&
      curRect &&
      curRect.height >= 85 &&
      currentEl?.dataset.platform !== "hero-bio" &&
      Math.random() < 0.48
    ) {
      queuedAction = "WALL_SLIDE_DESCEND";
      activeWallSide = queuedPoint.x >= curRect.left + curRect.width / 2 ? "right" : "left";
      willLedgeGrab = false;
    } else if (!isInnerMove && dy > 52 && dy < 235 && jumpDx < 210 && Math.random() < 0.45) {
      queuedAction = "CLIMB_DOWN";
      willLedgeGrab = false;
    } else {
      queuedAction = "JUMP";
      const isEdgeTarget =
        !isInnerMove && !targetEl.dataset.sliceable && targetEl.dataset.platform !== "hero-bio";
      willLedgeGrab =
        isEdgeTarget && (dy < -18 || (jumpDx > 75 && Math.random() < 0.48));
    }

    isScaredJump = !isInnerMove && (dy > 155 || jumpDx > 185);

    let edgeX = rawEdgeX;
    if (currentEl && currentEl.isConnected) {
      if (queuedAction === "WALL_SLIDE_DESCEND") {
        edgeX = getCardCornerTop(currentEl, activeWallSide, width).x;
      } else if (queuedAction === "STACK_SWAT_DROP" && curRect) {
        const midX = (docX + queuedPoint.x) * 0.5;
        edgeX = Math.max(curRect.left + 44, Math.min(curRect.right - 44, midX));
      }
      edgeTargetX = edgeX;
      const walkDist = Math.abs(edgeTargetX - docX);
      if (walkDist > 8) {
        mode = "WALK_TO_EDGE";
        walkSpeed = walkDist > 120 ? 285 : 170;
        targetYaw = edgeTargetX >= docX ? 1.25 : -1.25;
        clearLean(currentEl);
        return;
      }
    }

    executePostEdgeAction();
  };

  const landOnElement = (el: HTMLElement | null, impactVy = 0, lineRelY = 0) => {
    clearWallBend();
    idleExploreTimer = 0;
    idleLineYOffset = lineRelY;
    let surfaceType: "IDLE" | "STUMBLE" | "AWKWARD" | "CRASH" = "IDLE";
    if (el && el.isConnected) {
      const r = el.getBoundingClientRect();
      currentEl = el;
      landingSwatTimer = el.dataset.platform === "stack-arena" ? 0.34 : 0;
      let minLandX = clampWallXToViewport(r.left + 10, width);
      let maxLandX = Math.max(minLandX, clampWallXToViewport(r.right - 10, width));
      if (el.dataset.textContour === "true") {
        const samples = surface.getContourSamples(el);
        if (samples.length > 0) {
          minLandX = Math.max(minLandX, r.left + samples[0].x + 2);
          maxLandX =
            el.dataset.platform === "hero-iam"
              ? Math.max(minLandX, Math.min(r.right - 2, r.left + samples[samples.length - 1].x - 1))
              : Math.max(minLandX, Math.min(maxLandX, r.left + samples[samples.length - 1].x - 2));
        }
      }
      docX = Math.max(minLandX, Math.min(maxLandX, docX));
      idleOffsetX = Math.max(6, Math.min(r.width - 4, docX - r.left));
      currentLean = surface.computeSurfaceLean(el, docX);
      applyLean(el, currentLean);
      docY = surface.getTiltedOrWavySurfaceAtX(el, docX).y;

      if (el.dataset.platform === "users-badge") {
        badgeStompTimer = 0;
        lastStompedBadgeEl = el;
        playActionSound("card", 0.65);
        setBubble(Math.random() < 0.5 ? "WOW!!" : "KEREN!!", 0.85, "yellow");
      } else if (
        lastStompedBadgeEl &&
        el.dataset.platform !== "project-card"
      ) {
        lastStompedBadgeEl = null;
      }

      const fallDistance = Math.max(0, docY - dropStartDocY);
      const isLongFall = impactVy >= 500 || fallDistance >= 140;

      if (el.dataset.breakable === "true" && impactVy >= 500) {
        triggerFooterCrack(el);
        surfaceType = "CRASH";
      } else if (isLongFall && Math.random() < 0.25) {
        surfaceType = "AWKWARD";
      } else if (impactVy >= 380) {
        surfaceType = "STUMBLE";
      }
    } else {
      currentEl = null;
    }

    queuedEl = null;
    willLedgeGrab = false;
    willMissShortJump = false;
    vx = 0;
    vy = 0;
    lastHopScrollY = window.scrollY;

    if (surfaceType === "CRASH") {
      awkwardPose = pickAwkwardL();
      squash = 1.4;
      mode = "CRASH_RECOVERY";
      stateTimer = 0;
      stateDuration = 1.15;
      targetYaw = awkwardPose === "L_RIGHT" ? Math.PI * 0.48 : -Math.PI * 0.48;
      setBubble("ADUUHH!", 1.8, "pink");
    } else if (surfaceType === "AWKWARD") {
      awkwardPose = pickAwkwardL();
      mode = "AWKWARD_LANDING";
      stateTimer = 0;
      stateDuration = 1.5;
      targetYaw = awkwardPose === "L_RIGHT" ? Math.PI * 0.48 : -Math.PI * 0.48;
      setBubble(Math.random() < 0.5 ? "ADUUHH!" : "AWW!!", 1.4, "yellow");
    } else if (surfaceType === "STUMBLE") {
      squash = 0.9;
      mode = "STUMBLE_RECOVER";
      stateTimer = 0;
      stateDuration = 0.58;
      targetYaw = facingYaw >= 0 ? 0.3 : -0.3;
    } else {
      squash = Math.min(1.2, Math.max(0.7, impactVy / 520));
      mode = "IDLE";
      idleVariant = getIdleRestVariant(el);
      idleVariantTimer = 0;
      targetYaw = getIdleRestYaw(el);
    }
  };

  const syncCanvasPlacement = (scrollY: number, force = false) => {
    const OVERSCAN = 280;
    const shouldUseFixed = characterLayer !== "normal";
    const nextW = Math.max(1, Math.round(document.documentElement.clientWidth || window.innerWidth));
    const nextH = Math.max(1, Math.round(window.innerHeight));

    if (shouldUseFixed) {
      viewTopDocY = scrollY;
      const sizeChanged = force || !isFixedOverlayMode || renderWidth !== nextW || renderHeight !== nextH;
      width = nextW;
      height = nextH;
      isFixedOverlayMode = true;
      if (sizeChanged) {
        renderWidth = nextW;
        renderHeight = nextH;
        container.style.position = "fixed";
        container.style.top = "0px";
        container.style.left = "0px";
        container.style.right = "0px";
        container.style.bottom = "0px";
        container.style.width = "";
        container.style.height = "";
        camera.left = -renderWidth / 2;
        camera.right = renderWidth / 2;
        camera.top = renderHeight / 2;
        camera.bottom = -renderHeight / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(renderWidth, renderHeight, false);
        char.root.scale.setScalar(width < 640 ? 0.84 : 1);
      }
      return;
    }

    const footerBottom =
      (document.querySelector<HTMLElement>("footer")?.getBoundingClientRect().bottom ?? 0) + scrollY;
    const mainBottom =
      (document.querySelector<HTMLElement>("main")?.getBoundingClientRect().bottom ?? 0) + scrollY;
    const maxDocH = Math.max(nextH, Math.ceil(Math.max(footerBottom, mainBottom)));
    const desiredBufferH = Math.min(maxDocH, nextH + OVERSCAN * 2);

    const scrolledAboveBuffer = scrollY < viewTopDocY + 36 && viewTopDocY > 0;
    const scrolledBelowBuffer =
      scrollY + nextH > viewTopDocY + renderHeight - 36 && viewTopDocY + renderHeight < maxDocH;
    const widthChanged = nextW !== renderWidth;
    const bufferNeedsGrowth =
      desiredBufferH > renderHeight + 40 || (renderHeight > maxDocH && maxDocH > 0);

    if (
      force ||
      isFixedOverlayMode ||
      widthChanged ||
      bufferNeedsGrowth ||
      scrolledAboveBuffer ||
      scrolledBelowBuffer
    ) {
      width = nextW;
      height = nextH;
      isFixedOverlayMode = false;
      renderWidth = nextW;
      renderHeight = Math.min(maxDocH, Math.max(desiredBufferH, nextH + 120));
      viewTopDocY = Math.max(
        0,
        Math.min(Math.max(0, maxDocH - renderHeight), Math.round(scrollY - OVERSCAN))
      );

      container.style.position = "absolute";
      container.style.left = "0px";
      container.style.top = `${viewTopDocY}px`;
      container.style.right = "auto";
      container.style.bottom = "auto";
      container.style.width = `${renderWidth}px`;
      container.style.height = `${renderHeight}px`;

      camera.left = -renderWidth / 2;
      camera.right = renderWidth / 2;
      camera.top = renderHeight / 2;
      camera.bottom = -renderHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(renderWidth, renderHeight, false);
      char.root.scale.setScalar(width < 640 ? 0.84 : 1);
    } else {
      width = nextW;
      height = nextH;
    }
  };

  const handleResize = () => {
    syncCanvasPlacement(window.scrollY, true);
  };

  const handleArenaHit = (evt: Event) => {
    const detail = (evt as CustomEvent<{ docX: number; docY: number }>).detail;
    if (!detail) return;
    const nowMs = performance.now();
    if (nowMs - lastStackHitBurstAt > 85) {
      lastStackHitBurstAt = nowMs;
      spawnBurst(detail.docX, detail.docY, [0xffe066, 0x4f46e5, 0xa5d8ff, 0x18181b], 9, 4);
    }
  };

  if (!staticSit) {
    dragBridgeRef.current = {
    onDown: (clientX: number, clientY: number) => {
      clearLean(currentEl);
      clearWallBend();
      if (slicedBannerEl) {
        delete slicedBannerEl.dataset.sliced;
        slicedBannerEl = null;
      }
      currentEl = null;
      queuedEl = null;
      stackDropEl = null;
      idleExploreTimer = 0;
      idleLineYOffset = 0;
      rocketDetached = false;
      springVisibleTimer = 0;
      willLedgeGrab = false;
      willMissShortJump = false;
      isScaredJump = false;
      wasWallSlammed = false;
      isHardThrow = false;

      const nowMs = performance.now();
      const curScroll = window.scrollY;
      grabOffsetY = 24;
      docX = clampWallXToViewport(clientX, width);
      docY = Math.max(curScroll + 36, clientY + curScroll + grabOffsetY);
      dragVx = 0;
      dragSideDir = facingYaw >= 0 ? 1 : -1;
      vx = 0;
      vy = 0;
      ptrSamples.length = 0;
      ptrSamples.push({ x: clientX, y: clientY, t: nowMs });
      lastBurst = { vx: 0, vy: 0, speed: 0, t: nowMs };
      targetYaw = dragSideDir * Math.PI * 0.42;
      if (activeModalEl || activeSidebarEl) {
        setCharacterLayer("front");
      }
      mode = "DRAGGED";
      setBubble("WOAHHH!!", 1.6, "cyan");
    },
    onMove: (clientX: number, clientY: number) => {
      if (mode !== "DRAGGED") return;
      const nowMs = performance.now();
      ptrSamples.push({ x: clientX, y: clientY, t: nowMs });
      if (ptrSamples.length > 24) ptrSamples.shift();

      let ref = ptrSamples[0];
      for (let i = ptrSamples.length - 2; i >= 0; i--) {
        if (nowMs - ptrSamples[i].t >= 24) {
          ref = ptrSamples[i];
          break;
        }
      }
      const spanSec = Math.max(0.014, (nowMs - ref.t) / 1000);
      const segVx = (clientX - ref.x) / spanSec;
      const segVy = (clientY - ref.y) / spanSec;
      const segSpeed = Math.hypot(segVx, segVy);
      dragVx = dragVx * 0.45 + segVx * 0.55;
      if (Math.abs(segVx) > 55) {
        dragSideDir = segVx >= 0 ? 1 : -1;
      }
      if (
        (segSpeed >= 180 && (segSpeed >= lastBurst.speed * 0.72 || nowMs - lastBurst.t > 160)) ||
        nowMs - lastBurst.t > 850
      ) {
        lastBurst = { vx: segVx, vy: segVy, speed: segSpeed, t: nowMs };
      }

      const curScroll = window.scrollY;
      docX = Math.max(12, Math.min(width - 12, clientX));
      docY = Math.max(
        curScroll + 36,
        Math.min(curScroll + height + 16, clientY + curScroll + grabOffsetY)
      );
      targetYaw = dragSideDir * Math.PI * 0.42;
      if (grabHandleEl) {
        const hy = isFixedOverlayMode ? docY - curScroll : docY;
        grabHandleEl.style.position = isFixedOverlayMode ? "fixed" : "absolute";
        grabHandleEl.style.transform = `translate3d(${docX.toFixed(1)}px, ${hy.toFixed(1)}px, 0)`;
      }
      if (bubbleTimer < 0.25) {
        setBubble("WOAHHH!!", 0.9, "cyan");
      }
    },
    onUp: (clientX: number, clientY: number) => {
      if (mode !== "DRAGGED") return;
      const nowMs = performance.now();
      ptrSamples.push({ x: clientX, y: clientY, t: nowMs });

      const recent = ptrSamples.filter((s) => nowMs - s.t <= 420);
      const start = recent[0] ?? ptrSamples[0];
      const end = recent[recent.length - 1] ?? { x: clientX, y: clientY, t: nowMs };
      const spanSec = Math.max(0.016, (end.t - start.t) / 1000);
      let bestVx = (end.x - start.x) / spanSec;
      let bestVy = (end.y - start.y) / spanSec;
      let bestSpeed = Math.hypot(bestVx, bestVy);

      if (nowMs - lastBurst.t <= 850 && lastBurst.speed > bestSpeed) {
        bestVx = lastBurst.vx;
        bestVy = lastBurst.vy;
        bestSpeed = lastBurst.speed;
      }

      const totalMoved = Math.hypot(end.x - start.x, end.y - start.y);
      if (totalMoved < 16 && bestSpeed < 180) {
        vx = 0;
        vy = 60;
      } else {
        vx = Math.max(-2150, Math.min(2150, bestVx * 1.55));
        vy = Math.max(-1450, Math.min(1450, bestVy * 1.25));
        if (Math.abs(vx) >= 220 && vy > -220 && vy < 280) {
          vy = Math.min(vy, -Math.max(330, Math.abs(vx) * 0.28));
        }
      }

      const speed = Math.hypot(vx, vy);
      isHardThrow = speed >= 220;
      wasWallSlammed = false;
      throwElapsed = 0;
      dropStartDocY = docY;
      targetYaw = Math.abs(vx) > 40 ? (vx >= 0 ? 0.55 : -0.55) : dragSideDir * 0.35;
      mode = "THROWN";
      lastHopScrollY = window.scrollY;
      setBubble(isHardThrow ? "WOAAAHHH!!" : "WOAH!", 1.2, "cyan");
    },
    updateBanner: (
      nextText: string,
      nextHeader?: string,
      nextTone?: CharacterBannerTone
    ) => {
      char.placard?.updateContent(nextText, nextHeader, nextTone);
    },
    };
  }

  const handleWindowPointerMove = (e: PointerEvent) => {
    if (mode !== "DRAGGED") return;
    dragBridgeRef.current?.onMove(e.clientX, e.clientY);
  };

  const handleWindowPointerUp = (e: PointerEvent) => {
    if (mode !== "DRAGGED") return;
    dragBridgeRef.current?.onUp(e.clientX, e.clientY);
  };

  window.addEventListener("resize", handleResize);
  window.visualViewport?.addEventListener("resize", handleResize);
  window.addEventListener("char:arena-hit", handleArenaHit);
  window.addEventListener("pointermove", handleWindowPointerMove, { passive: true });
  window.addEventListener("pointerup", handleWindowPointerUp);
  window.addEventListener("pointercancel", handleWindowPointerUp);

  let lastTime = performance.now();
  let clock = 0;
  let rafId = 0;

  const animate = (now: number) => {
    const curScrollY = window.scrollY;
    syncCanvasPlacement(curScrollY);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    clock += dt;
    if (landingSwatTimer > 0) landingSwatTimer = Math.max(0, landingSwatTimer - dt);
    if (bubbleTimer > 0) bubbleTimer = Math.max(0, bubbleTimer - dt);

    const rawScrollDelta = curScrollY - lastScrollY;
    lastScrollY = curScrollY;
    smoothVelocity = smoothVelocity * 0.72 + rawScrollDelta * 0.28;
    if (Math.abs(rawScrollDelta) > 1) {
      idleExploreTimer = 0;
    }

    if (staticSit) {
      mode = "IDLE";
      idleVariant = "SIT_EDGE";
      targetYaw = 0.35;
      surfaceTiltZ = 0;
      if (!currentEl || !currentEl.isConnected) {
        initOnHero();
      }
      if (currentEl && currentEl.isConnected) {
        const r = currentEl.getBoundingClientRect();
        const maxOff = Math.max(24, r.width - 72);
        docX = r.left + Math.max(24, Math.min(idleOffsetX, maxOff));
        docY = r.top + curScrollY;
      }

      let yawDiff = targetYaw - facingYaw;
      while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
      while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
      facingYaw += yawDiff * Math.min(1, dt * 12);
      char.root.rotation.y = facingYaw;
      char.root.rotation.z = 0;

      updateCharacterAndRocketPose({
        char,
        tetherRocket,
        mode: "IDLE",
        idleVariant: "SIT_EDGE",
        clock,
        dt,
        stateTimer: 0,
        stateDuration: 1,
        walkSpeed: 0,
        dragVx: 0,
        vy: 0,
        isScaredJump: false,
        isHardThrow: false,
        awkwardPose: "L_RIGHT",
        squash: 0,
        rocketAnchorX: 0,
        rocketAnchorY: 0,
        ropeSwingAngle: 0,
        rocketDetached: false,
        rocketDocX: 0,
        rocketDocY: 0,
        width: renderWidth,
        height: renderHeight,
        curScrollY: viewTopDocY,
        docX,
        docY,
        onSquashChange: () => {},
        onRocketDetachedUpdate: () => {},
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
      return;
    }

    if (loaderStepClearTimer > 0) {
      loaderStepClearTimer -= dt;
      if (loaderStepClearTimer <= 0) {
        clearDotStep();
      }
    }

    const foundLoaderEl = document.querySelector<HTMLElement>('[data-loading-screen="true"]');
    const dotPoint = (dotEl: HTMLElement) => {
      const r = dotEl.getBoundingClientRect();
      return {
        x: r.left + r.width / 2,
        y: r.top + curScrollY + 2,
      };
    };

    if (
      foundLoaderEl &&
      foundLoaderEl.dataset.loadingExiting !== "true" &&
      !loaderActive &&
      !keepLoaderLayerDuringExitJump
    ) {
      const firstDot =
        foundLoaderEl.querySelector<HTMLElement>('[data-loader-dot="0"][data-dot-visible="true"]') ??
        foundLoaderEl.querySelector<HTMLElement>('[data-loader-dot="0"]');
      if (firstDot) {
        const pt = dotPoint(firstDot);
        loaderActive = true;
        loaderCurrentIdx = 0;
        loaderDir = 1;
        loaderPauseTimer = 0;
        currentEl = null;
        queuedEl = null;
        idleLineYOffset = 0;
        docX = pt.x;
        docY = pt.y - 38;
        loaderHopStartX = docX;
        loaderHopStartY = docY;
        loaderHopEndX = pt.x;
        loaderHopEndY = pt.y;
        loaderHopPeakY = pt.y - 42;
        stateTimer = 0;
        stateDuration = 0.22;
        vx = 0;
        vy = 120;
        targetYaw = 0.45;
        setCharacterLayer("loader");
        mode = "LOADER_HOP";
      }
    } else if (loaderActive && foundLoaderEl && foundLoaderEl.dataset.loadingExiting === "true") {
      loaderActive = false;
      keepLoaderLayerDuringExitJump = true;
      clearDotStep();
      currentEl = null;
      queuedEl = null;
      willLedgeGrab = false;
      isScaredJump = false;
      idleLineYOffset = 0;
      const heroIam = document.querySelector<HTMLElement>('[data-platform="hero-iam"]');
      const heroIamRect = heroIam?.getBoundingClientRect();
      const isHeroIamVisible = Boolean(
        heroIam &&
          heroIamRect &&
          heroIamRect.top >= 40 &&
          heroIamRect.bottom <= height - 20
      );
      const heroTarget = isHeroIamVisible
        ? heroIam
        : surface.findBestVisiblePlatformNearX(docX);
      if (heroTarget && heroTarget.isConnected) {
        const pt = surface.getClosestLandingPoint(heroTarget, docX);
        queuedEl = heroTarget;
        queuedPoint = pt;
        const needsWideJump =
          Math.abs(pt.y - docY) > 200 || Math.abs(pt.x - docX) > getMaxJumpReachX();
        launchProjectileJump(pt.x, pt.y, needsWideJump, false);
        setBubble(heroTarget.dataset.platform === "hero-iam" ? "HALO!!" : "WEE!!", 1.0, "cyan");
      } else {
        keepLoaderLayerDuringExitJump = false;
        setCharacterLayer("normal");
        queuedEl = surface.findFooterElement();
        willLedgeGrab = false;
        vx = 0;
        vy = 60;
        dropStartDocY = docY;
        mode = "FALL_GRAVITY";
      }
    } else if (!foundLoaderEl && (loaderActive || keepLoaderLayerDuringExitJump)) {
      loaderActive = false;
      keepLoaderLayerDuringExitJump = false;
      clearDotStep();
      if (!activeModalEl) {
        setCharacterLayer("normal");
      }
    }

    const foundModalEl =
      foundLoaderEl || keepLoaderLayerDuringExitJump
        ? null
        : document.querySelector<HTMLElement>('[data-modal-card="true"]');
    const foundSidebarEl =
      foundLoaderEl || keepLoaderLayerDuringExitJump || foundModalEl
        ? null
        : document.querySelector<HTMLElement>(
            '[data-sidebar-open="true"] [data-sidebar-card="true"]'
          );

    const charScreenY = docY - curScrollY;
    const isFarOffscreenForOverlay =
      charScreenY < -height * 0.15 || charScreenY > height * 1.05;

    if (foundSidebarEl && foundSidebarEl !== activeSidebarEl) {
      if (!isBusyForOverlayClimb(mode)) {
        if (isFarOffscreenForOverlay) {
          const visibleFallback =
            surface.findBestVisiblePlatformNearX(docX) ?? foundSidebarEl;
          startGutterEscape(visibleFallback, charScreenY > 0 ? "up" : "down");
        } else {
          startSidebarClimb(foundSidebarEl);
        }
      }
    } else if (!foundSidebarEl && activeSidebarEl) {
      activeSidebarEl = null;
      activeSidebarThemeEl = null;
      clearLean(currentEl);
      clearWallBend();
      currentEl = null;
      queuedEl = null;
      queuedAction = "JUMP";
      willLedgeGrab = false;
      willMissShortJump = false;
      isScaredJump = false;
      idleExploreTimer = 0;
      idleLineYOffset = 0;
      setCharacterLayer("normal");

      docX = Math.max(28, Math.min(width - 28, docX));
      docY = Math.max(curScrollY + 24, Math.min(curScrollY + height - 20, docY));

      if (mode !== "DRAGGED") {
        const bestTarget = surface.findBestVisiblePlatformNearX(docX);
        if (bestTarget) {
          const pt = surface.getClosestLandingPoint(bestTarget, docX);
          queuedEl = bestTarget;
          queuedPoint = pt;
          willLedgeGrab =
            bestTarget.dataset.breakable !== "true" && Math.abs(pt.y - docY) > 120;
          const needsWideJump =
            Math.abs(pt.y - docY) > 200 || Math.abs(pt.x - docX) > getMaxJumpReachX();
          launchProjectileJump(pt.x, pt.y, needsWideJump, false);
          setBubble("WEE!!", 0.9, "cyan");
        } else {
          vx = 0;
          vy = -120;
          dropStartDocY = docY;
          mode = "FALL_GRAVITY";
        }
      }
    }

    if (foundModalEl && foundModalEl !== activeModalEl) {
      if (!isBusyForOverlayClimb(mode)) {
        if (isFarOffscreenForOverlay) {
          const visibleFallback =
            surface.findBestVisiblePlatformNearX(docX) ?? foundModalEl;
          startGutterEscape(visibleFallback, charScreenY > 0 ? "up" : "down");
        } else {
          startModalClimb(foundModalEl);
        }
      }
    } else if (!foundModalEl && activeModalEl) {
      const wasModalEl = activeModalEl;
      activeModalEl = null;
      clearLean(currentEl);
      clearWallBend();
      currentEl = null;
      queuedEl = null;
      queuedAction = "JUMP";
      willLedgeGrab = false;
      willMissShortJump = false;
      isScaredJump = false;
      idleExploreTimer = 0;
      idleLineYOffset = 0;
      setCharacterLayer("normal");

      docX = Math.max(28, Math.min(width - 28, docX));
      docY = Math.max(curScrollY + 24, Math.min(curScrollY + height - 20, docY));
      if (wasModalEl === slicedBannerEl) slicedBannerEl = null;

      if (mode !== "DRAGGED") {
        const bestTarget = surface.findBestVisiblePlatformNearX(docX);
        if (bestTarget) {
          const pt = surface.getClosestLandingPoint(bestTarget, docX);
          queuedEl = bestTarget;
          queuedPoint = pt;
          willLedgeGrab = bestTarget.dataset.breakable !== "true" && Math.abs(pt.y - docY) > 120;
          const needsWideJump =
            Math.abs(pt.y - docY) > 200 || Math.abs(pt.x - docX) > getMaxJumpReachX();
          launchProjectileJump(pt.x, pt.y, needsWideJump, false);
          setBubble("WEE!!", 0.9, "cyan");
        } else {
          vx = 0;
          vy = -120;
          dropStartDocY = docY;
          mode = "FALL_GRAVITY";
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      p.vy += GRAVITY * 0.55 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.mesh.rotation.x += 11 * dt;
      p.mesh.rotation.y += 13 * dt;
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, 1 - p.life / p.maxLife);
      p.mesh.position.set(p.x - renderWidth / 2, renderHeight / 2 - (p.y - viewTopDocY), 20);
      if (p.life >= p.maxLife) {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        mat.dispose();
        particles.splice(i, 1);
      }
    }

    if (brokenFooterEl && footerHealTimer > 0) {
      footerHealTimer -= dt;
      if (footerHealTimer <= 0) {
        delete brokenFooterEl.dataset.broken;
        brokenFooterEl = null;
      }
    }

    if (slicedBannerEl && mode !== "SLICE_RUN" && mode !== "SLICE_STRIKE") {
      if (docY > sliceBottomY + 26 || Math.abs(docY - sliceBottomY) > 360) {
        delete slicedBannerEl.dataset.sliced;
        slicedBannerEl = null;
      }
    }

    if (springVisibleTimer > 0 || mode === "SPRING_COMPRESS") {
      springPad.group.visible = true;
      if (mode !== "SPRING_COMPRESS") {
        springVisibleTimer -= dt;
        springWobbleTimer += dt;
        springSquishY =
          1 + Math.sin(springWobbleTimer * 30) * Math.exp(-springWobbleTimer * 5.5) * 0.48;
        if (springVisibleTimer <= 0) {
          springPad.group.visible = false;
        }
      }
      springPad.coilGroup.scale.set(1, Math.max(0.35, springSquishY), 1);
      springPad.group.position.set(
        springDocX - renderWidth / 2,
        renderHeight / 2 - (springDocY - viewTopDocY),
        -4
      );
    } else {
      springPad.group.visible = false;
    }

    const screenYNow = docY - curScrollY;
    const farOffTop = screenYNow < -height * 0.45;
    const farOffBottom = screenYNow > height * 1.18;
    const isCatchupOrManual =
      mode === "RUN_TO_GUTTER" ||
      mode === "GUTTER_HOP_OUT" ||
      mode === "GUTTER_FREEFALL" ||
      mode === "ROCKET_TETHER_ASCENT" ||
      mode === "ROCKET_SWING_LAUNCH" ||
      mode === "MODAL_JUMP_BEHIND" ||
      mode === "MODAL_CLIMB_BEHIND" ||
      mode === "SIDEBAR_CLIMB_LEFT" ||
      mode === "SIDEBAR_HOP_THEME" ||
      mode === "SIDEBAR_WALK_THEME" ||
      mode === "LOADER_HOP" ||
      loaderActive ||
      keepLoaderLayerDuringExitJump ||
      activeModalEl !== null ||
      activeSidebarEl !== null ||
      mode === "DRAGGED" ||
      mode === "THROWN" ||
      mode === "WALL_SPLAT" ||
      mode === "DIZZY_STUNNED" ||
      mode === "AWKWARD_LANDING" ||
      mode === "STUMBLE_RECOVER" ||
      mode === "CRASH_RECOVERY";

    if ((farOffTop || farOffBottom) && !isCatchupOrManual) {
      leftBehindTimer += dt;
      if (leftBehindTimer > 0.16 && Math.abs(smoothVelocity) < 20) {
        leftBehindTimer = 0;
        const visibleTarget = surface.findBestVisiblePlatformNearX(docX);
        if (visibleTarget) {
          clearWallBend();
          stackDropEl = null;
          startGutterEscape(visibleTarget, farOffTop ? "down" : "up");
        }
      }
    } else if (!farOffTop && !farOffBottom) {
      leftBehindTimer = 0;
    }

    // --- STATE MACHINE ---
    if (mode === "DRAGGED") {
      const targetTilt = Math.max(-0.45, Math.min(0.45, -dragVx * 0.00055));
      surfaceTiltZ += (targetTilt - surfaceTiltZ) * Math.min(1, dt * 16);
    } else if (mode === "WALL_SPLAT") {
      stateTimer += dt;
      docX = wallSplatSide === "left" ? 16 : width - 16;
      docY = Math.max(curScrollY + 42, Math.min(curScrollY + height - 18, docY));
      surfaceTiltZ *= 0.8;
      if (stateTimer >= stateDuration) {
        vx = wallReboundVx;
        vy = wallReboundVy;
        docX += wallSplatSide === "left" ? 6 : -6;
        targetYaw = vx >= 0 ? 0.55 : -0.55;
        mode = "THROWN";
      }
    } else if (mode === "THROWN") {
      throwElapsed += dt;
      const prevY = docY;
      const prevVy = vy;
      const throwGravity = isHardThrow ? GRAVITY * 0.56 : GRAVITY;
      vy = Math.min(1380, vy + throwGravity * dt);
      vx *= Math.pow(0.995, dt * 60);
      docX += vx * dt;
      docY += vy * dt;
      maybeSpeakLongFallBubble(180, 380, 0.6);

      if (isHardThrow) {
        surfaceTiltZ += (vx >= 0 ? -13 : 13) * dt;
      } else {
        surfaceTiltZ *= 0.9;
      }

      if (docX <= 16 && vx < 0) {
        handleSideWallImpact("left");
      } else if (docX >= width - 16 && vx > 0) {
        handleSideWallImpact("right");
      } else if (docY - curScrollY <= 40 && vy < 0) {
        docY = curScrollY + 40;
        vy = Math.max(110, -vy * 0.45);
        wasWallSlammed = true;
        setBubble("DUK!!", 0.75, "pink");
        spawnBurst(docX, docY - 36, [0xffe066, 0x4f46e5, 0xa5d8ff], 12, 4);
        playActionSound("wall", 0.72);
      }

      const skipFloorMidAirFlight =
        isHardThrow && !wasWallSlammed && Math.abs(vx) >= 280 && throwElapsed < 0.72;
      const docFloorY = Math.max(
        curScrollY + height,
        document.documentElement.scrollHeight - 24
      );
      const hitDocBottom = docY >= docFloorY;
      if (mode === "THROWN" && ((vy > 0 && !skipFloorMidAirFlight) || hitDocBottom)) {
        const hit = skipFloorMidAirFlight
          ? null
          : surface.findDropSurfaceCrossing(
              docX,
              prevY,
              docY,
              [container, grabHandleEl],
              activeModalEl
            );
        let hitEl: HTMLElement | null = hit?.el ?? null;
        let hitY = hit?.surfaceY ?? docY;

        if (!hitEl && hitDocBottom) {
          hitEl = surface.findFooterElement() ?? surface.findBestVisiblePlatformNearX(docX);
          if (hitEl) {
            const r = hitEl.getBoundingClientRect();
            docX = Math.max(r.left + 12, Math.min(r.right - 12, docX));
            hitY = surface.getTiltedOrWavySurfaceAtX(hitEl, docX).y;
          } else {
            const fallbackEl =
              surface.findBestVisiblePlatformNearX(docX) ?? surface.findFooterElement();
            if (fallbackEl && fallbackEl.isConnected) {
              const pt = surface.getClosestLandingPoint(fallbackEl, docX);
              docX = pt.x;
              docY = pt.y;
              hitEl = fallbackEl;
            } else {
              hitY = docFloorY;
            }
          }
        }

        if (hit || hitDocBottom) {
          docY = hitY;
          surfaceTiltZ = 0;
          idleLineYOffset = hit && hitEl === hit.el ? hit.lineRelY : 0;
          const fallDist = Math.max(0, docY - dropStartDocY);
          const isDeepFall = prevVy >= 500 || fallDist >= 150;
          if (hitEl && hitEl.isConnected) {
            const r = hitEl.getBoundingClientRect();
            currentEl = hitEl;
            currentLean = surface.computeSurfaceLean(hitEl, docX);
            idleOffsetX = Math.max(8, Math.min(r.width - 8, docX - r.left));
            applyLean(hitEl, currentLean);
            if (hitEl.dataset.platform === "stack-arena") {
              landingSwatTimer = 0.34;
            }
            if (hitEl.dataset.breakable === "true" && prevVy >= 500) {
              triggerFooterCrack(hitEl);
            }
          } else {
            currentEl = null;
          }

          vx = 0;
          vy = 0;
          lastHopScrollY = curScrollY;

          if (wasWallSlammed) {
            awkwardPose = pickAwkwardL();
            mode = "DIZZY_STUNNED";
            stateTimer = 0;
            stateDuration = 4.2;
            targetYaw = awkwardPose === "L_RIGHT" ? Math.PI * 0.48 : -Math.PI * 0.48;
            setBubble("ADUUHH..", 3.2, "pink");
            spawnBurst(docX, docY + 4, [0xffe066, 0x4f46e5, 0x18181b], 16, 4.5);
            playActionSound("dizzy");
          } else if (isDeepFall && Math.random() < 0.45) {
            awkwardPose = pickAwkwardL();
            mode = "AWKWARD_LANDING";
            stateTimer = 0;
            stateDuration = 1.5;
            targetYaw = awkwardPose === "L_RIGHT" ? Math.PI * 0.48 : -Math.PI * 0.48;
            setBubble(Math.random() < 0.5 ? "ADUUHH!" : "AWW!!", 1.4, "yellow");
            playActionSound("wall", 0.55);
          } else if (prevVy >= 380) {
            mode = "STUMBLE_RECOVER";
            stateTimer = 0;
            stateDuration = 0.55;
            setBubble("WHOA!", 0.7, "yellow");
          } else {
            squash = Math.min(1.1, Math.max(0.65, prevVy / 520));
            mode = "IDLE";
            idleVariant = getIdleRestVariant(currentEl);
            idleVariantTimer = 0;
            targetYaw = getIdleRestYaw(currentEl);
          }
        }
      }
    } else if (mode === "DIZZY_STUNNED" || mode === "AWKWARD_LANDING") {
      if (currentEl && currentEl.isConnected) {
        const r = currentEl.getBoundingClientRect();
        docX = clampWallXToViewport(
          r.left + Math.min(idleOffsetX, Math.max(8, r.width - 8)),
          width
        );
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y + idleLineYOffset;
        surfaceTiltZ = -surf.angleRad;
      }
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        mode = "IDLE";
        idleVariant = getIdleRestVariant(currentEl);
        idleVariantTimer = 0;
        targetYaw = getIdleRestYaw(currentEl);
        lastHopScrollY = curScrollY;
      }
    } else if (mode === "STUMBLE_RECOVER") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y + idleLineYOffset;
        surfaceTiltZ = -surf.angleRad;
      }
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        mode = "IDLE";
        idleVariant = getIdleRestVariant(currentEl);
        idleVariantTimer = 0;
        targetYaw = getIdleRestYaw(currentEl);
      }
    } else if (mode === "SLICE_RUN") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y;
        surfaceTiltZ = -surf.angleRad;
      }
      const diff = edgeTargetX - docX;
      const step = walkSpeed * dt;
      if (Math.abs(diff) <= step) {
        docX = edgeTargetX;
        mode = "SLICE_STRIKE";
        stateTimer = 0;
        stateDuration = 0.24;
        targetYaw = 0.2;
        if (currentEl) {
          const r = currentEl.getBoundingClientRect();
          sliceBottomY = r.bottom + curScrollY;
          currentEl.dataset.sliced = "true";
          slicedBannerEl = currentEl;
          spawnBurst(docX, docY + 18, [0xffe066, 0x4f46e5, 0xa5d8ff, 0xfaf7f2], 14, 4.5);
          playActionSound("slice");
        }
      } else {
        docX += Math.sign(diff) * step;
      }
    } else if (mode === "SLICE_STRIKE") {
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        dropStartDocY = docY;
        vy = 110;
        vx = 0;
        mode = "SLICE_DROP_THROUGH";
        lastHopScrollY = curScrollY;
        if (
          (queuedEl && queuedEl.isConnected && queuedPoint.y - docY >= 130) ||
          sliceBottomY - docY >= 130
        ) {
          setBubble("WOAHHHH!!", 1.15, "cyan");
        }
      }
    } else if (mode === "SLICE_DROP_THROUGH") {
      surfaceTiltZ *= 0.85;
      vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * dt);
      docY += vy * dt;

      if (docY > sliceBottomY + 24 && queuedEl && queuedEl.isConnected) {
        const pt = surface.getClosestLandingPoint(queuedEl, docX);
        const dx = pt.x - docX;
        const timeLeft = Math.max(0.2, (pt.y - docY) / Math.max(240, vy));
        vx = Math.max(-240, Math.min(240, dx / timeLeft));
        mode = "FALL_GRAVITY";
      }
    } else if (mode === "RUN_TO_GUTTER") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y;
        surfaceTiltZ = -surf.angleRad;
      }
      const diff = edgeTargetX - docX;
      const step = walkSpeed * dt;
      if (Math.abs(diff) <= step) {
        docX = edgeTargetX;
        const hopOutTime = 0.28;
        vx = (gutterTargetX - docX) / hopOutTime;
        vy = -175;
        stateTimer = 0;
        stateDuration = hopOutTime;
        mode = "GUTTER_HOP_OUT";
        targetYaw = gutterTargetX > width / 2 ? -0.35 : 0.35;
      } else {
        docX += Math.sign(diff) * step;
      }
    } else if (mode === "GUTTER_HOP_OUT") {
      surfaceTiltZ *= 0.85;
      stateTimer += dt;
      vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * dt);
      docX += vx * dt;
      docY += vy * dt;

      if (stateTimer >= stateDuration || Math.abs(docX - gutterTargetX) < 6) {
        docX = gutterTargetX;
        vx = 0;
        if (gutterDirection === "up") {
          vy = 0;
          rocketDetached = false;
          rocketAnchorX = gutterTargetX;
          rocketAnchorY = docY - ROPE_LENGTH - 50;
          mode = "ROCKET_TETHER_ASCENT";
          setBubble("MELUNCUUUR!!", 1.1, "yellow");
        } else {
          dropStartDocY = docY;
          mode = "GUTTER_FREEFALL";
          setBubble("WOAHHHH!!", 1.3, "cyan");
        }
      }
    } else if (mode === "GUTTER_FREEFALL") {
      surfaceTiltZ *= 0.85;
      vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * dt);
      docY += vy * dt;
      maybeSpeakLongFallBubble(0, 240, 0.55);

      const footerEl = surface.findFooterElement();
      if (footerEl) {
        const footerTop = footerEl.getBoundingClientRect().top + curScrollY;
        if (docY >= footerTop) {
          const pt = surface.getClosestLandingPoint(footerEl, docX);
          docX = Math.abs(pt.x - docX) < 120 ? pt.x : clampXToViewport(docX, width);
          docY = footerTop;
          landOnElement(footerEl, vy);
        }
      }

      if (mode === "GUTTER_FREEFALL") {
        const catchTarget = surface.findFirstPlatformBelowForGrab(docY, gutterTargetX);
        if (catchTarget) {
          const r = catchTarget.getBoundingClientRect();
          const cardEdgeX =
            gutterTargetX >= width / 2
              ? clampXToViewport(r.right - 14, width)
              : clampXToViewport(r.left + 14, width);
          const cardTopY = surface.getTiltedOrWavySurfaceAtX(catchTarget, cardEdgeX).y;
          const verticalRoom = cardTopY + 46 - docY;
          const dx = cardEdgeX - docX;

          if (verticalRoom > 70 && verticalRoom < 360) {
            const estTime = verticalRoom / Math.max(260, vy);
            const maxDriftDist = MAX_AIR_STEER_SPEED * estTime;

            if (Math.abs(dx) <= Math.max(95, maxDriftDist + 24)) {
              const steerSpeed =
                Math.sign(dx) *
                Math.min(
                  MAX_AIR_STEER_SPEED,
                  Math.abs(dx) / Math.max(0.22, estTime)
                );
              docX += steerSpeed * dt;

              if (Math.abs(cardEdgeX - docX) < 28 && verticalRoom <= 76) {
                queuedEl = catchTarget;
                queuedPoint = {
                  x: cardEdgeX,
                  y: cardTopY,
                  lean: cardEdgeX >= r.left + r.width / 2 ? "right" : "left",
                };
                willLedgeGrab = true;
                vx = (cardEdgeX - docX) / Math.max(0.12, verticalRoom / Math.max(280, vy));
                mode = "FALL_GRAVITY";
              }
            } else {
              docX += (gutterTargetX - docX) * Math.min(1, dt * 6);
            }
          } else {
            docX += (gutterTargetX - docX) * Math.min(1, dt * 6);
          }
        } else {
          docX += (gutterTargetX - docX) * Math.min(1, dt * 6);
        }
      }
    } else if (mode === "ROCKET_TETHER_ASCENT") {
      const safeAnchorMin = Math.min(width - 28, 30);
      const safeAnchorMax = Math.max(safeAnchorMin, width - 30);
      const clampedGutterX = Math.max(safeAnchorMin, Math.min(safeAnchorMax, gutterTargetX));
      rocketAnchorX += (clampedGutterX - rocketAnchorX) * Math.min(1, dt * 10);

      const distBelowViewport = Math.max(0, docY - (curScrollY + height * 0.72));
      const adaptiveAscentSpeed = Math.max(ROCKET_ASCENT_SPEED, distBelowViewport * 3.8);
      rocketAnchorY -= adaptiveAscentSpeed * dt;

      ropeSwingAngle = Math.sin(clock * 5.6) * 0.32;
      const handX = rocketAnchorX + Math.sin(ropeSwingAngle) * ROPE_LENGTH;
      const handY = rocketAnchorY + Math.cos(ropeSwingAngle) * ROPE_LENGTH;
      docX = Math.max(28, Math.min(width - 28, handX));
      docY = handY + 50;
      surfaceTiltZ = -ropeSwingAngle * 0.72;
      targetYaw = docX >= rocketAnchorX ? 0.35 : -0.35;

      const targetTop = surface.findBestVisiblePlatformNearX(gutterTargetX);
      if (targetTop) {
        const pt = surface.getClosestLandingPoint(targetTop, docX);
        if (docY <= pt.y - 24) {
          queuedEl = targetTop;
          queuedPoint = pt;
          stateTimer = 0;
          stateDuration = 0.38;
          mode = "ROCKET_SWING_LAUNCH";
        }
      }
    } else if (mode === "ROCKET_SWING_LAUNCH") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / stateDuration);
      rocketAnchorY -= 120 * (1 - p) * dt;

      const dirToCard = Math.sign((queuedPoint.x || width / 2) - rocketAnchorX) || -1;
      ropeSwingAngle =
        p < 0.45
          ? -dirToCard * 0.42 * Math.sin((p / 0.45) * (Math.PI / 2))
          : -dirToCard * 0.42 + dirToCard * 0.92 * ((p - 0.45) / 0.55);

      const handX = rocketAnchorX + Math.sin(ropeSwingAngle) * ROPE_LENGTH;
      const handY = rocketAnchorY + Math.cos(ropeSwingAngle) * ROPE_LENGTH;
      docX = Math.max(28, Math.min(width - 28, handX));
      docY = handY + 50;
      surfaceTiltZ = -ropeSwingAngle * 0.75;
      targetYaw = dirToCard > 0 ? 0.65 : -0.65;

      if (p >= 1) {
        rocketDetached = true;
        rocketDocX = rocketAnchorX;
        rocketDocY = rocketAnchorY;
        willLedgeGrab = false;
        isScaredJump = false;
        const destPt =
          queuedEl && queuedEl.isConnected
            ? surface.getClosestLandingPoint(queuedEl, docX)
            : queuedPoint;
        queuedPoint = destPt;
        const maxSwingSpan = Math.max(260, width * 0.72);
        const dx = Math.max(-maxSwingSpan, Math.min(maxSwingSpan, destPt.x - docX));
        const dist = Math.hypot(dx, destPt.y - docY);
        const flightT = Math.max(0.45, Math.min(0.75, dist / 680 + 0.25));
        vx = dx / flightT;
        vy = Math.min(
          -180,
          (destPt.y - docY - 0.5 * GRAVITY * flightT * flightT) / flightT
        );
        jumpDuration = flightT;
        jumpElapsed = 0;
        mode = "JUMP_PHYSICS";
        lastHopScrollY = curScrollY;
      }
    } else if (mode === "WALK_TO_EDGE") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y;
        surfaceTiltZ = -surf.angleRad;
      }
      const diff = edgeTargetX - docX;
      const stepDist = walkSpeed * dt;
      // If a floating users-badge sits ahead on the current project card, hop up and stomp it!
      if (!activeModalEl && currentEl?.dataset.platform === "project-card") {
        const badgeEl = findProjectBadgeFor(currentEl);
        if (badgeEl && badgeEl !== lastStompedBadgeEl) {
          const br = badgeEl.getBoundingClientRect();
          const badgeCenterX = br.left + br.width * 0.5;
          const movingTowardBadge =
            Math.sign(diff) === Math.sign(badgeCenterX - docX) ||
            Math.abs(badgeCenterX - docX) < 120;
          if (movingTowardBadge && Math.abs(badgeCenterX - docX) <= 150) {
            if (jumpOntoUsersBadge(badgeEl)) {
              return;
            }
          }
        }
      }
      if (Math.abs(diff) <= stepDist) {
        docX = edgeTargetX;
        if (
          !didTeeterOnThisSequence &&
          walkSpeed >= 170 &&
          currentEl &&
          currentEl.isConnected &&
          currentEl.dataset.platform !== "hero-marquee" &&
          queuedAction !== "SPRING_JUMP" &&
          queuedAction !== "STACK_SWAT_DROP" &&
          Math.random() < 0.38
        ) {
          didTeeterOnThisSequence = true;
          teeterRecoverySpoken = false;
          const geom = getRotatedRectGeometry(currentEl);
          teeterSide = docX >= geom.cx ? "right" : "left";
          applyLean(currentEl, teeterSide);
          stateTimer = 0;
          stateDuration = 1.18;
          mode = "TEETER_BALANCE";
          targetYaw = teeterSide === "right" ? 1.15 : -1.15;
          setBubble("WADUH! HAMPIR!!", 0.9, "yellow");
        } else {
          executePostEdgeAction();
        }
      } else {
        docX += Math.sign(diff) * stepDist;
      }
    } else if (mode === "TEETER_BALANCE") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / stateDuration);
      const inwardDir = teeterSide === "right" ? -1 : 1;
      if (p >= 0.72) {
        if (!teeterRecoverySpoken) {
          teeterRecoverySpoken = true;
          setBubble("FYUUH!!", 0.65, "cyan");
        }
        clearLean(currentEl);
        docX += inwardDir * dt * 32;
      }
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y;
        const wobbleTilt =
          p < 0.72
            ? Math.sin(clock * 22) * 0.08 + (teeterSide === "right" ? -0.14 : 0.14)
            : 0;
        surfaceTiltZ = -surf.angleRad + wobbleTilt;
      }
      if (p >= 1) {
        if (queuedAction === "WALL_SLIDE_DESCEND" && currentEl && currentEl.isConnected) {
          docX = getCardCornerTop(currentEl, activeWallSide, width).x;
        }
        executePostEdgeAction();
      }
    } else if (mode === "STACK_SWAT_DROP") {
      surfaceTiltZ *= 0.88;
      vy = Math.min(380, vy + GRAVITY * 0.64 * dt);
      docX += vx * dt;
      docY += vy * dt;

      if (stackDropEl && stackDropEl.isConnected) {
        const ar = stackDropEl.getBoundingClientRect();
        const minX = clampXToViewport(ar.left + 32, width);
        const maxX = clampXToViewport(ar.right - 32, width);
        if (docX < minX) {
          docX = minX;
          vx = Math.abs(vx) || 110;
        } else if (docX > maxX) {
          docX = maxX;
          vx = -(Math.abs(vx) || 110);
        }
      }

      if (docY >= stackArenaDropEndY || !stackDropEl || !stackDropEl.isConnected) {
        stackDropEl = null;
        if (queuedEl && queuedEl.isConnected) {
          const pt = surface.getClosestLandingPoint(queuedEl, docX);
          queuedPoint = pt;
          willLedgeGrab = false;
          launchProjectileJump(pt.x, pt.y, false);
        } else {
          vy = 60;
          mode = "FALL_GRAVITY";
        }
      }
    } else if (mode === "WALL_MOUNT_DOWN") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / stateDuration);
      const eased = p * p * (3 - 2 * p);
      if (currentEl && currentEl.isConnected) {
        const corner = getCardCornerTop(currentEl, activeWallSide, width);
        docY = corner.y + eased * 47;
        const wallX = getCardWallX(currentEl, activeWallSide, width, docY);
        docX = wallMountStartX + (wallX - wallMountStartX) * eased;
        const wallTilt = -surface.getTiltedOrWavySurfaceAtX(currentEl, wallX).angleRad;
        surfaceTiltZ += (wallTilt - surfaceTiltZ) * Math.min(1, dt * 16);
        if (p >= 1) {
          docX = wallX;
          docY = corner.y + 47;
          wallSlideEndY = Math.max(docY + 22, wallSlideEndY);
          mode = "WALL_SLIDE_DOWN";
        }
      } else {
        clearWallBend();
        vy = 40;
        mode = "FALL_GRAVITY";
      }
    } else if (mode === "SPRING_COMPRESS") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / stateDuration);
      springSquishY = 1 - p * 0.58;
      docY = springDocY - springSquishY * 20;
      surfaceTiltZ *= 0.85;
      if (p >= 1) {
        springWobbleTimer = 0;
        springVisibleTimer = 0.55;
        spawnBurst(springDocX, springDocY - 6, [0xffe066, 0x4f46e5, 0xfaf7f2], 10, 4);
        if (queuedEl && queuedEl.isConnected) {
          const pt = surface.getClosestLandingPoint(queuedEl, docX);
          launchProjectileJump(pt.x, pt.y, true);
        } else {
          const fallbackTarget = surface.findBestVisiblePlatformNearX(docX);
          if (fallbackTarget) {
            const pt = surface.getClosestLandingPoint(fallbackTarget, docX);
            queuedEl = fallbackTarget;
            queuedPoint = pt;
            launchProjectileJump(pt.x, pt.y, true);
          } else {
            vy = 40;
            vx = 0;
            mode = "FALL_GRAVITY";
          }
        }
      }
    } else if (mode === "WALL_SLIDE_DOWN") {
      docY += 145 * dt;
      if (currentEl && currentEl.isConnected) {
        docX = getCardWallX(currentEl, activeWallSide, width, docY);
        surfaceTiltZ +=
          (-surface.getTiltedOrWavySurfaceAtX(currentEl, docX).angleRad - surfaceTiltZ) *
          Math.min(1, dt * 16);
      }
      if (docY >= wallSlideEndY) {
        docY = wallSlideEndY;
        mode = "WALL_HOLD_PEEK";
        stateTimer = 0;
        stateDuration = 0.28;
      }
    } else if (mode === "WALL_HOLD_PEEK") {
      if (currentEl && currentEl.isConnected) {
        docX = getCardWallX(currentEl, activeWallSide, width, docY);
        surfaceTiltZ +=
          (-surface.getTiltedOrWavySurfaceAtX(currentEl, docX).angleRad - surfaceTiltZ) *
          Math.min(1, dt * 16);
      }
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        clearWallBend();
        if (queuedEl && queuedEl.isConnected) {
          const pt = surface.getClosestLandingPoint(queuedEl, docX);
          queuedPoint = pt;
          launchProjectileJump(pt.x, pt.y, false);
        } else {
          vy = 40;
          vx = activeWallSide === "right" ? 30 : -30;
          mode = "FALL_GRAVITY";
        }
      }
    } else if (mode === "WALL_CLIMB_UP") {
      docY -= 145 * dt;
      if (queuedEl && queuedEl.isConnected) {
        const corner = getCardCornerTop(queuedEl, activeWallSide, width);
        wallClimbTopY = corner.y;
        docX = getCardWallX(queuedEl, activeWallSide, width, docY);
        surfaceTiltZ +=
          (-surface.getTiltedOrWavySurfaceAtX(queuedEl, docX).angleRad - surfaceTiltZ) *
          Math.min(1, dt * 16);
      }
      if (docY <= wallClimbTopY + 47) {
        docY = wallClimbTopY + 47;
        ledgeTopY = wallClimbTopY;
        wallMountStartX = docX;
        clearWallBend();
        mode = "LEDGE_PULL_UP";
        stateTimer = 0;
        stateDuration = 0.42;
      }
    } else if (mode === "FEAR_PEEK") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y;
        surfaceTiltZ = -surf.angleRad;
      }
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        if (queuedAction === "CLIMB_DOWN") {
          mode = "CLIMB_DOWN_HANG";
          stateTimer = 0;
          stateDuration = 0.74;
          hangAnchorY = docY;
          targetYaw = Math.PI;
        } else {
          mode = "ANTICIPATION";
          stateTimer = 0;
          stateDuration = 0.18;
        }
      }
    } else if (mode === "CLIMB_DOWN_HANG") {
      surfaceTiltZ *= 0.85;
      stateTimer += dt;
      const p = Math.min(1, stateTimer / stateDuration);
      if (p < 0.85 && currentEl && currentEl.isConnected) {
        hangAnchorY = surface.getTiltedOrWavySurfaceAtX(currentEl, docX).y;
      }
      if (p < 0.48) {
        docY = hangAnchorY + (p / 0.48) * 50;
      } else if (p < 0.85) {
        docY = hangAnchorY + 50 + ((p - 0.48) / 0.37) * 2;
      } else {
        dropStartDocY = docY;
        vy = 30;
        vx = queuedEl ? Math.max(-180, Math.min(180, (queuedPoint.x - docX) * 1.2)) : 0;
        targetYaw = queuedPoint.x >= docX ? 0.35 : -0.35;
        mode = "FALL_GRAVITY";
        if (queuedPoint.y - docY >= 130) {
          setBubble("WOAHHHH!!", 1.0, "cyan");
        }
      }
    } else if (mode === "FALL_GRAVITY") {
      surfaceTiltZ *= 0.85;
      const prevY = docY;
      const prevVy = vy;
      vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * dt);
      docX = clampXToViewport(docX + vx * dt, width);
      docY += vy * dt;
      maybeSpeakLongFallBubble(130, 320, 0.55);

      if (!queuedEl || !queuedEl.isConnected) {
        willLedgeGrab = false;
        const dropHit =
          vy > 0
            ? surface.findDropSurfaceCrossing(
                docX,
                prevY,
                docY,
                [container, grabHandleEl],
                activeModalEl
              )
            : null;
        if (dropHit && dropHit.el.isConnected) {
          docY = dropHit.surfaceY;
          landOnElement(dropHit.el, prevVy, dropHit.lineRelY);
        } else {
          const fallbackTarget =
            surface.findFirstPlatformBelowForGrab(docY, docX) ??
            surface.findBestVisiblePlatformNearX(docX) ??
            surface.findFooterElement();
          if (fallbackTarget && fallbackTarget.isConnected) {
            queuedEl = fallbackTarget;
            queuedPoint = surface.getClosestLandingPoint(fallbackTarget, docX);
            const dropSpan = Math.max(40, queuedPoint.y - docY);
            const estTime = Math.sqrt((2 * dropSpan) / GRAVITY);
            vx = Math.max(
              -MAX_AIR_STEER_SPEED,
              Math.min(MAX_AIR_STEER_SPEED, (queuedPoint.x - docX) / Math.max(0.25, estTime))
            );
          } else {
            const docFloorY = Math.max(
              curScrollY + height,
              document.documentElement.scrollHeight - 24
            );
            if (docY >= docFloorY) {
              docY = docFloorY;
              vy = 0;
              vx = 0;
            }
          }
        }
      } else {
        const targetY = surface.getTiltedOrWavySurfaceAtX(queuedEl, docX).y;

        if (willLedgeGrab) {
          const grabY = targetY + 48;
          if (vy > 0 && docY >= grabY) {
            docY = grabY;
            ledgeTopY = targetY;
            if (prevVy >= 600 && queuedEl && queuedEl.dataset.breakable !== "true") {
              applyLean(queuedEl, queuedPoint.lean);
              slippedFromEl = queuedEl;
              mode = "SLIP_LEDGE_GRAB";
              stateTimer = 0;
              stateDuration = 0.36;
            } else {
              mode = "LEDGE_GRAB";
              stateTimer = 0;
              stateDuration = 0.28;
            }
            targetYaw = Math.PI * 0.92;
            vx = 0;
            vy = 0;
          }
        } else if (vy > 0 && docY >= targetY) {
          docY = targetY;
          landOnElement(queuedEl, prevVy);
        }
      }
    } else if (mode === "SLIP_LEDGE_GRAB") {
      if (queuedEl && queuedEl.isConnected) {
        ledgeTopY = surface.getTiltedOrWavySurfaceAtX(queuedEl, docX).y;
      }
      docY = ledgeTopY + 50 + (stateTimer / stateDuration) * 10;
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        clearLean(queuedEl);
        const allPlatforms = surface.queryPlatforms();
        const lowerPlatforms = allPlatforms.filter((el) => {
          if (el === slippedFromEl) return false;
          const r = el.getBoundingClientRect();
          const topY = r.top + curScrollY;
          const edgeX =
            docX >= r.left + r.width / 2
              ? clampXToViewport(r.right - 14, width)
              : clampXToViewport(r.left + 14, width);
          return topY > ledgeTopY + 75 && Math.abs(edgeX - docX) <= 185;
        });

        lowerPlatforms.sort(
          (a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top
        );

        const nextLower = lowerPlatforms[0] ?? surface.findFooterElement();
        slippedFromEl = null;
        queuedEl = nextLower;

        if (nextLower) {
          const pt = surface.getClosestLandingPoint(nextLower, docX);
          queuedPoint = pt;
          const isFooter = nextLower.dataset.breakable === "true";
          willLedgeGrab = !isFooter;
          const dropDist = Math.max(60, pt.y - docY);
          const estTime = Math.sqrt((2 * dropDist) / GRAVITY);
          vx = Math.max(
            -MAX_AIR_STEER_SPEED,
            Math.min(MAX_AIR_STEER_SPEED, (pt.x - docX) / Math.max(0.25, estTime))
          );
          vy = 220;
        } else {
          willLedgeGrab = false;
          vx = 0;
          vy = 220;
        }
        dropStartDocY = docY;
        setBubble("WOAHHHH!!", 1.1, "cyan");
        mode = "FALL_GRAVITY";
      }
    } else if (mode === "ANTICIPATION") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y;
        surfaceTiltZ = -surf.angleRad;
      }
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        if (queuedEl && queuedEl.isConnected) {
          if (queuedAction === "WALL_CLIMB_TARGET") {
            const tr = queuedEl.getBoundingClientRect();
            activeWallSide = docX >= tr.left + tr.width / 2 ? "right" : "left";
            const corner = getCardCornerTop(queuedEl, activeWallSide, width);
            const wallMidY = corner.y + Math.min(tr.height * 0.62, 105);
            const wallX = getCardWallX(queuedEl, activeWallSide, width, wallMidY);
            wallClimbTopY = corner.y;
            launchProjectileJump(wallX, wallMidY, false, true);
          } else {
            const pt = surface.getClosestLandingPoint(queuedEl, docX);
            const dx = Math.abs(pt.x - docX);
            const dyAbs = Math.abs(pt.y - docY);
            willMissShortJump =
              queuedAction === "JUMP" &&
              queuedEl.dataset.inner !== "true" &&
              (dx > getMaxJumpReachX() * 0.78 || dyAbs > 125) &&
              Math.random() < 0.25;
            const aimX =
              willMissShortJump && !willLedgeGrab ? docX + (pt.x - docX) * 0.72 : pt.x;
            launchProjectileJump(aimX, pt.y, false);
          }
        } else {
          const fallbackTarget = surface.findBestVisiblePlatformNearX(docX);
          if (fallbackTarget) {
            beginSequenceTo(fallbackTarget);
          } else {
            vy = 40;
            vx = 0;
            mode = "FALL_GRAVITY";
          }
        }
      }
    } else if (mode === "JUMP_PHYSICS") {
      surfaceTiltZ *= 0.85;
      jumpElapsed += dt;
      const prevVy = vy;
      vy = Math.min(MAX_FALL_SPEED, vy + GRAVITY * dt);
      docX += vx * dt;
      docY += vy * dt;
      maybeSpeakLongFallBubble(130, 320, 0.55);

      if (queuedAction === "WALL_CLIMB_TARGET" && queuedEl && queuedEl.isConnected) {
        if (jumpElapsed >= jumpDuration * 0.88) {
          applyWallBend(queuedEl, activeWallSide);
          targetYaw = activeWallSide === "right" ? -Math.PI * 0.52 : Math.PI * 0.52;
          vx = 0;
          vy = 0;
          docX = getCardWallX(queuedEl, activeWallSide, width, docY);
          mode = "WALL_CLIMB_UP";
        }
      } else if (
        willMissShortJump &&
        !willLedgeGrab &&
        jumpElapsed >= jumpDuration * 0.72 &&
        vy > -60
      ) {
        willMissShortJump = false;
        isScaredJump = true;
        const lowerTarget =
          surface.findFirstPlatformBelowForGrab(docY, docX) ??
          surface.findFooterElement() ??
          queuedEl;
        if (lowerTarget && lowerTarget.isConnected) {
          queuedEl = lowerTarget;
          const lPt = surface.getClosestLandingPoint(lowerTarget, docX);
          queuedPoint = lPt;
          willLedgeGrab = !lowerTarget.dataset.breakable && Math.abs(lPt.x - docX) > 45;
          vx = Math.max(-MAX_AIR_STEER_SPEED, Math.min(MAX_AIR_STEER_SPEED, (lPt.x - docX) * 0.8));
        } else {
          willLedgeGrab = false;
          vx *= 0.4;
        }
        setBubble("WOAHHHH!!", 1.1, "cyan");
        mode = "FALL_GRAVITY";
      } else {
        const targetY =
          queuedEl && queuedEl.isConnected
            ? surface.getTiltedOrWavySurfaceAtX(queuedEl, docX).y
            : queuedPoint.y;

        if (willLedgeGrab) {
          const grabY = targetY + 48;
          if (vy > 0 && docY >= grabY) {
            docY = grabY;
            ledgeTopY = targetY;
            if (willMissShortJump && queuedEl && queuedEl.dataset.breakable !== "true") {
              willMissShortJump = false;
              applyLean(queuedEl, queuedPoint.lean);
              slippedFromEl = queuedEl;
              mode = "SLIP_LEDGE_GRAB";
              stateTimer = 0;
              stateDuration = 0.36;
              setBubble("WADUH!", 0.7, "yellow");
            } else {
              mode = "LEDGE_GRAB";
              stateTimer = 0;
              stateDuration = 0.28;
            }
            targetYaw = Math.PI * 0.92;
            vx = 0;
            vy = 0;
          }
        } else if (vy > 0 && docY >= targetY) {
          docY = targetY;
          landOnElement(queuedEl, prevVy);
        } else if (jumpElapsed >= jumpDuration) {
          if (queuedEl && queuedEl.isConnected && docY >= targetY - 24) {
            docY = targetY;
            landOnElement(queuedEl, prevVy);
          } else {
            willLedgeGrab = false;
            dropStartDocY = docY;
            mode = "FALL_GRAVITY";
          }
        }
      }
    } else if (mode === "LOADER_HOP") {
      surfaceTiltZ *= 0.85;
      const loaderContainer = document.querySelector<HTMLElement>('[data-loading-screen="true"]');
      const curDotEl = loaderContainer?.querySelector<HTMLElement>(
        `[data-loader-dot="${loaderCurrentIdx}"]`
      );
      if (curDotEl && curDotEl.isConnected) {
        const curPt = dotPoint(curDotEl);
        loaderHopEndX = curPt.x;
        loaderHopEndY = curPt.y;
      }

      if (loaderPauseTimer > 0 || stateTimer >= stateDuration) {
        docX = loaderHopEndX;
        docY = loaderHopEndY;
        vy = 0;
        vx = 0;
        loaderPauseTimer = Math.max(0, loaderPauseTimer - dt);
        if (loaderPauseTimer <= 0 && loaderContainer) {
          let nextDir = loaderDir;
          if (loaderCurrentIdx >= 3) nextDir = -1;
          else if (loaderCurrentIdx <= 0) nextDir = 1;
          const nextIdx = loaderCurrentIdx + nextDir;
          const nextDotEl = loaderContainer.querySelector<HTMLElement>(
            `[data-loader-dot="${nextIdx}"][data-dot-visible="true"]`
          );
          if (nextDotEl) {
            const nextPt = dotPoint(nextDotEl);
            loaderDir = nextDir;
            loaderCurrentIdx = nextIdx;
            loaderHopStartX = docX;
            loaderHopStartY = docY;
            loaderHopEndX = nextPt.x;
            loaderHopEndY = nextPt.y;
            loaderHopPeakY = Math.min(docY, nextPt.y) - 42;
            stateTimer = 0;
            stateDuration = 0.25;
            vy = -150;
            targetYaw = nextPt.x >= docX ? 0.65 : -0.65;
          }
        }
      } else {
        stateTimer += dt;
        const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
        const inv = 1 - p;
        docX = loaderHopStartX + (loaderHopEndX - loaderHopStartX) * p;
        docY = inv * inv * loaderHopStartY + 2 * inv * p * loaderHopPeakY + p * p * loaderHopEndY;
        vy =
          (2 * inv * (loaderHopPeakY - loaderHopStartY) +
            2 * p * (loaderHopEndY - loaderHopPeakY)) /
          Math.max(0.01, stateDuration);
        if (p >= 1) {
          docX = loaderHopEndX;
          docY = loaderHopEndY;
          vy = 0;
          squash = 0.85;
          loaderPauseTimer = 0.08;
          if (curDotEl && curDotEl.isConnected) {
            clearDotStep();
            curDotEl.dataset.charStepped = "true";
            loaderSteppedEl = curDotEl;
            loaderStepClearTimer = 0.16;
          }
        }
      }
    } else if (mode === "SIDEBAR_CLIMB_LEFT") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
      if (activeSidebarEl && activeSidebarEl.isConnected) {
        const sr = activeSidebarEl.getBoundingClientRect();
        const themeEl = activeSidebarThemeEl ?? activeSidebarEl;
        const tr = themeEl.getBoundingClientRect();
        const SIDEBAR_SHADOW_LEFT = 10;
        modalTargetX = Math.max(14, sr.left - SIDEBAR_SHADOW_LEFT - 5);
        modalClimbStartY = Math.min(
          curScrollY + height - 24,
          tr.top + curScrollY + Math.max(76, tr.height + 34)
        );
        modalClimbEndY = tr.top + curScrollY + 6;
      }
      const inv = 1 - p;
      if (p < 0.55) {
        const jp = p / 0.55;
        const jInv = 1 - jp;
        docX = modalStartX + (modalTargetX - modalStartX) * (1 - Math.pow(1 - jp, 2));
        docY =
          jInv * jInv * modalStartY +
          2 * jInv * jp * modalPeakY +
          jp * jp * modalClimbStartY;
      } else {
        setCharacterLayer("front");
        const cp = (p - 0.55) / 0.45;
        docX = modalTargetX;
        docY = modalClimbStartY + (modalClimbEndY - modalClimbStartY) * cp;
      }
      vy =
        (2 * inv * (modalPeakY - modalStartY) +
          2 * p * (modalClimbStartY - modalPeakY)) /
        Math.max(0.01, stateDuration);
      surfaceTiltZ *= 0.85;
      if (p >= 1) {
        const themeEl = activeSidebarThemeEl ?? activeSidebarEl;
        const tr = themeEl?.getBoundingClientRect();
        modalStartX = docX;
        modalStartY = docY;
        // First hop strictly onto the far-left edge of the Theme section card
        modalTargetX = tr ? tr.left + 12 : Math.min(width - 64, docX + 36);
        modalClimbEndY = tr ? tr.top + curScrollY : docY;
        modalPeakY = Math.max(curScrollY + 32, Math.min(modalStartY, modalClimbEndY) - 28);
        setCharacterLayer("front");
        stateTimer = 0;
        stateDuration = 0.48;
        targetYaw = 0.85;
        mode = "SIDEBAR_HOP_THEME";
        setBubble("HAP!", 0.65, "yellow");
      }
    } else if (mode === "SIDEBAR_HOP_THEME") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
      const themeEl = activeSidebarThemeEl ?? activeSidebarEl;
      if (themeEl && themeEl.isConnected) {
        const tr = themeEl.getBoundingClientRect();
        modalTargetX = tr.left + 12;
        modalClimbEndY = tr.top + curScrollY;
      }
      const inv = 1 - p;
      docX = modalStartX + (modalTargetX - modalStartX) * p;
      docY =
        inv * inv * modalStartY +
        2 * inv * p * modalPeakY +
        p * p * modalClimbEndY;
      vy =
        (2 * inv * (modalPeakY - modalStartY) +
          2 * p * (modalClimbEndY - modalPeakY)) /
        Math.max(0.01, stateDuration);
      surfaceTiltZ *= 0.85;
      if (p >= 1) {
        docX = modalTargetX;
        docY = modalClimbEndY;
        vx = 0;
        vy = 0;
        squash = 0.6;
        walkSpeed = 250;
        edgeTargetX = themeEl && themeEl.isConnected
          ? themeEl.getBoundingClientRect().left + themeEl.getBoundingClientRect().width * 0.25
          : docX + 52;
        targetYaw = 1.25;
        mode = "SIDEBAR_WALK_THEME";
      }
    } else if (mode === "SIDEBAR_WALK_THEME") {
      const themeEl = activeSidebarThemeEl ?? activeSidebarEl;
      if (themeEl && themeEl.isConnected) {
        const tr = themeEl.getBoundingClientRect();
        edgeTargetX = tr.left + tr.width * 0.25;
        docY = tr.top + curScrollY;
      }
      const diff = edgeTargetX - docX;
      const step = walkSpeed * dt;
      surfaceTiltZ *= 0.85;
      if (Math.abs(diff) <= step) {
        docX = edgeTargetX;
        vx = 0;
        vy = 0;
        currentEl = themeEl;
        queuedEl = null;
        if (themeEl && themeEl.isConnected) {
          const tr = themeEl.getBoundingClientRect();
          idleOffsetX = Math.max(12, Math.min(tr.width - 12, docX - tr.left));
        }
        mode = "IDLE";
        idleVariant = "SIT_EDGE";
        idleVariantTimer = 0;
        targetYaw = 0.72;
      } else {
        docX += Math.sign(diff) * step;
        targetYaw = diff >= 0 ? 1.25 : -1.25;
      }
    } else if (mode === "MODAL_JUMP_BEHIND") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
      if (activeModalEl && activeModalEl.isConnected) {
        const mr = activeModalEl.getBoundingClientRect();
        const safeLeft = Math.max(24, mr.left + 32);
        const safeRight = Math.max(safeLeft + 24, mr.right - 96);
        modalTargetX = Math.max(safeLeft, Math.min(safeRight, modalTargetX));
        const modalTopDocY = mr.top + curScrollY;
        const climbDepth = Math.min(115, Math.max(82, mr.height * 0.28));
        modalClimbStartY = Math.min(mr.bottom + curScrollY - 24, modalTopDocY + climbDepth);
      }
      const easedX = 1 - Math.pow(1 - p, 2);
      const inv = 1 - p;
      docX = modalStartX + (modalTargetX - modalStartX) * easedX;
      docY = inv * inv * modalStartY + 2 * inv * p * modalPeakY + p * p * modalClimbStartY;
      vy =
        (2 * inv * (modalPeakY - modalStartY) + 2 * p * (modalClimbStartY - modalPeakY)) /
        Math.max(0.01, stateDuration);
      surfaceTiltZ *= 0.85;
      if (p >= 1) {
        docX = modalTargetX;
        docY = modalClimbStartY;
        vx = 0;
        vy = 0;
        stateTimer = 0;
        stateDuration = 0.62;
        targetYaw = 0.14;
        mode = "MODAL_CLIMB_BEHIND";
      }
    } else if (mode === "MODAL_CLIMB_BEHIND") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
      if (activeModalEl && activeModalEl.isConnected) {
        const mr = activeModalEl.getBoundingClientRect();
        const safeLeft = Math.max(24, mr.left + 32);
        const safeRight = Math.max(safeLeft + 24, mr.right - 96);
        docX = Math.max(safeLeft, Math.min(safeRight, modalTargetX));
        ledgeTopY = mr.top + curScrollY;
        modalClimbEndY = ledgeTopY + 48;
      }
      const eased = 1 - Math.pow(1 - p, 2);
      docY = modalClimbStartY + (modalClimbEndY - modalClimbStartY) * eased;
      surfaceTiltZ *= 0.85;
      if (p >= 1) {
        docY = modalClimbEndY;
        queuedEl = activeModalEl;
        queuedAction = "JUMP";
        mode = "LEDGE_GRAB";
        stateTimer = 0;
        stateDuration = 0.28;
        targetYaw = 0.14;
        setBubble("HAP!", 0.6, "yellow");
      }
    } else if (mode === "LEDGE_GRAB") {
      surfaceTiltZ *= 0.85;
      if (queuedEl && queuedEl.isConnected) {
        ledgeTopY = surface.getTiltedOrWavySurfaceAtX(queuedEl, docX).y;
      }
      docY = ledgeTopY + 50;
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        mode = "LEDGE_PULL_UP";
        stateTimer = 0;
        stateDuration = 0.44;
      }
    } else if (mode === "LEDGE_PULL_UP") {
      stateTimer += dt;
      const p = Math.min(1, stateTimer / stateDuration);
      const eased = 1 - Math.pow(1 - p, 2);
      if (activeModalEl && queuedEl === activeModalEl && p >= 0.36) {
        setCharacterLayer("front");
      }
      if (queuedAction === "WALL_CLIMB_TARGET" && queuedEl && queuedEl.isConnected) {
        const corner = getCardCornerTop(queuedEl, activeWallSide, width);
        const pullTopX = corner.x + (activeWallSide === "right" ? -10 : 10);
        ledgeTopY = corner.y;
        docX = wallMountStartX + (pullTopX - wallMountStartX) * eased;
        docY = ledgeTopY + 47 * (1 - eased);
      } else {
        if (queuedEl && queuedEl.isConnected) {
          ledgeTopY = surface.getTiltedOrWavySurfaceAtX(queuedEl, docX).y;
        }
        docY = ledgeTopY + 50 * (1 - eased);
      }
      if (p >= 1) {
        docY = ledgeTopY;
        landOnElement(queuedEl, 120);
      }
    } else if (mode === "CRASH_RECOVERY") {
      if (currentEl && currentEl.isConnected) {
        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y + idleLineYOffset;
        surfaceTiltZ = -surf.angleRad;
      }
      stateTimer += dt;
      if (stateTimer >= stateDuration) {
        mode = "IDLE";
        idleVariant = getIdleRestVariant(currentEl);
        idleVariantTimer = 0;
        targetYaw = getIdleRestYaw(currentEl);
      }
    } else {
      // IDLE
      const isModalRest =
        currentEl?.dataset.modalCard === "true" ||
        (activeModalEl !== null && currentEl === activeModalEl);
      const isSidebarRest =
        currentEl?.dataset.sidebarThemeCard === "true" ||
        (activeSidebarEl !== null && currentEl === activeSidebarThemeEl);
      idleVariantTimer += dt;
      if (
        currentEl?.dataset.platform === "hero-iam" ||
        isModalRest ||
        isSidebarRest
      ) {
        idleVariant = "SIT_EDGE";
        targetYaw = 0.72;
      } else if (idleVariantTimer > 3.0) {
        idleVariantTimer = 0;
        const allowSitEdge =
          currentEl?.dataset.textContour !== "true" && currentEl?.dataset.platform !== "hero-role";
        const variants: IdleVariant[] = [
          "BREATHE",
          allowSitEdge ? "SIT_EDGE" : "STRETCH",
          "LOOK_AROUND",
          "HOP_WARMUP",
        ];
        const curIdx = variants.indexOf(idleVariant);
        idleVariant = variants[(curIdx + 1) % variants.length];
      }

      if (currentEl && currentEl.isConnected) {
        const measureEl =
          currentEl.dataset.platform === "hero-role"
            ? currentEl.querySelector<HTMLElement>(".animate-brutal-rotate") ?? currentEl
            : currentEl;
        const r = measureEl.getBoundingClientRect();
        let minOffset = isModalRest ? 28 : currentEl.dataset.platform === "hero-iam" ? 6 : 10;
        let maxOffset = isModalRest
          ? Math.max(minOffset, r.width - 96)
          : currentEl.dataset.platform === "hero-iam"
            ? r.width - 4
            : r.width - 10;
        if (currentEl.dataset.textContour === "true" && idleLineYOffset === 0) {
          const samples = surface.getContourSamples(currentEl);
          if (samples.length > 0) {
            minOffset = Math.max(minOffset, samples[0].x + 2);
            maxOffset =
              currentEl.dataset.platform === "hero-iam"
                ? Math.max(minOffset, Math.min(r.width - 2, samples[samples.length - 1].x - 1))
                : Math.max(minOffset, Math.min(maxOffset, samples[samples.length - 1].x - 2));
          }
        }
        const desiredX = clampWallXToViewport(
          r.left + Math.max(minOffset, Math.min(idleOffsetX, maxOffset)),
          width
        );
        docX += (desiredX - docX) * Math.min(1, dt * 10);

        const surf = surface.getTiltedOrWavySurfaceAtX(currentEl, docX);
        docY = surf.y + idleLineYOffset;
        surfaceTiltZ += (-surf.angleRad - surfaceTiltZ) * Math.min(1, dt * 14);

        if (activeModalEl && activeModalEl.isConnected) {
          if (currentEl !== activeModalEl) {
            idleExploreTimer += dt;
            if (idleExploreTimer > 0.9) {
              idleExploreTimer = 0;
              startModalClimb(activeModalEl);
            }
          }
        } else if (activeSidebarEl && activeSidebarEl.isConnected) {
          // Stay calmly seated in the middle of the sidebar Theme section while menu is open
        } else {
          const scrollDelta = curScrollY - lastHopScrollY;
          const outTop = r.top < 84;
          const outBottom = r.top > height - 48;
          const isNormalScroll = Math.abs(smoothVelocity) < 20;
          const hopScrollThreshold = width < 640 ? 150 : 96;

          if (isNormalScroll && (r.top > height * 1.15 || r.bottom < -height * 0.25)) {
            const best = surface.findBestVisiblePlatformNearX(docX);
            if (best) {
              startGutterEscape(best, r.top > height * 1.15 ? "up" : "down");
            }
          } else if (
            isNormalScroll &&
            (outTop || (scrollDelta > hopScrollThreshold && rawScrollDelta > 0))
          ) {
            const next = surface.findNextReachablePlatform("down", currentEl, docX, docY);
            if (next) beginSequenceTo(next);
          } else if (
            isNormalScroll &&
            (outBottom || (scrollDelta < -hopScrollThreshold && rawScrollDelta < 0))
          ) {
            const prev = surface.findNextReachablePlatform("up", currentEl, docX, docY);
            if (prev) beginSequenceTo(prev);
          } else if (
            currentEl.dataset.platform === "users-badge" &&
            Math.abs(rawScrollDelta) < 1 &&
            Math.abs(smoothVelocity) < 2
          ) {
            // Brief bouncy stomp on the users badge, then hop down below
            badgeStompTimer += dt;
            if (badgeStompTimer > 0.65) {
              badgeStompTimer = 0;
              const siblingCard =
                currentEl.parentElement?.querySelector<HTMLElement>(
                  '[data-platform="project-card"]'
                ) ?? null;
              const lowerTarget =
                surface.findNextReachablePlatform("down", siblingCard ?? currentEl, docX, docY) ??
                siblingCard;
              if (lowerTarget && lowerTarget.isConnected) {
                clearLean(currentEl);
                queuedEl = lowerTarget;
                queuedPoint = surface.getClosestLandingPoint(lowerTarget, docX - 40);
                queuedAction = "JUMP";
                willLedgeGrab = false;
                willMissShortJump = false;
                isScaredJump = false;
                launchProjectileJump(queuedPoint.x, queuedPoint.y, false, false);
              }
            }
          } else if (
            currentEl.dataset.platform === "project-card" &&
            Math.abs(rawScrollDelta) < 1 &&
            Math.abs(smoothVelocity) < 2
          ) {
            const badgeEl = findProjectBadgeFor(currentEl);
            if (badgeEl && badgeEl !== lastStompedBadgeEl) {
              idleExploreTimer += dt;
              if (idleExploreTimer > 0.45) {
                jumpOntoUsersBadge(badgeEl);
              }
            }
          } else if (
            currentEl.dataset.platform !== "hero-iam" &&
            Math.abs(rawScrollDelta) < 1 &&
            Math.abs(smoothVelocity) < 2 &&
            getOuterCardRoot(currentEl) !== null
          ) {
            idleExploreTimer += dt;
            if (idleExploreTimer > 3.6) {
              idleExploreTimer = 0;
              const innerStep = findInteriorSiblingStep(currentEl);
              if (innerStep) beginSequenceTo(innerStep);
            }
          }
        }
      } else if (activeModalEl && activeModalEl.isConnected) {
        startModalClimb(activeModalEl);
      } else {
        const best =
          surface.findBestVisiblePlatformNearX(docX) ??
          surface.findNextReachablePlatform("down", null, docX, docY) ??
          surface.findNextReachablePlatform("up", null, docX, docY) ??
          surface.findFooterElement();
        if (best) {
          const pt = surface.getClosestLandingPoint(best, docX);
          if (Math.abs(pt.y - docY) > 380) {
            startGutterEscape(best, pt.y < docY ? "up" : "down");
          } else {
            beginSequenceTo(best);
          }
        }
      }
    }

    if (!cachedStackArena || !cachedStackArena.isConnected) {
      cachedStackArena = document.querySelector<HTMLElement>('[data-platform="stack-arena"]');
    }
    if (cachedStackArena && cachedStackArena.isConnected) {
      const ar = cachedStackArena.getBoundingClientRect();
      const arTop = ar.top + curScrollY;
      const arBottom = ar.bottom + curScrollY;
      if (
        docX >= ar.left - 85 &&
        docX <= ar.right + 85 &&
        docY >= arTop - 45 &&
        docY <= arBottom + 85
      ) {
        const isEnergetic =
          landingSwatTimer > 0 ||
          mode === "STACK_SWAT_DROP" ||
          mode === "DRAGGED" ||
          mode === "THROWN" ||
          mode === "JUMP_PHYSICS" ||
          mode === "FALL_GRAVITY" ||
          mode === "GUTTER_FREEFALL" ||
          mode === "SLICE_DROP_THROUGH" ||
          mode === "WALL_MOUNT_DOWN" ||
          mode === "WALL_SLIDE_DOWN" ||
          mode === "CLIMB_DOWN_HANG" ||
          mode === "WALK_TO_EDGE" ||
          mode === "RUN_TO_GUTTER";
        if (isEnergetic) {
          const swatPower =
            mode === "STACK_SWAT_DROP" || mode === "THROWN"
              ? 1.45
              : mode === "FALL_GRAVITY" ||
                  mode === "GUTTER_FREEFALL" ||
                  landingSwatTimer > 0
                ? 1.25
                : 1.0;
          window.dispatchEvent(
            new CustomEvent("char:arena-motion", {
              detail: { docX, docY, vx, vy, mode, swatPower },
            })
          );
        }
      }
    }

    let yawDiff = targetYaw - facingYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    const yawRate =
      mode === "AWKWARD_LANDING" || mode === "CRASH_RECOVERY" || mode === "DIZZY_STUNNED"
        ? 18
        : 12;
    facingYaw += yawDiff * Math.min(1, dt * yawRate);
    char.root.rotation.y = facingYaw;
    char.root.rotation.z = surfaceTiltZ;

    if (char.placard && initialSitBannerMode) {
      const isSittingOnHeroIam =
        !foundLoaderEl &&
        !keepLoaderLayerDuringExitJump &&
        !activeModalEl &&
        !activeSidebarEl &&
        mode === "IDLE" &&
        idleVariant === "SIT_EDGE" &&
        currentEl?.dataset.platform === "hero-iam";

      const targetBannerScale = isSittingOnHeroIam ? 1 : 0;
      char.placard.setSideLayout(width >= 920);
      const lerpSpeed = targetBannerScale === 1 ? 14 : 18;
      bannerScale += (targetBannerScale - bannerScale) * Math.min(1, dt * lerpSpeed);
      if (bannerScale < 0.02) {
        bannerScale = 0;
        char.placard.group.visible = false;
      } else {
        char.placard.group.visible = true;
        char.placard.group.scale.setScalar(bannerScale);
      }
    }

    const jitterX = updateCharacterAndRocketPose({
      char,
      tetherRocket,
      mode,
      idleVariant,
      clock,
      dt,
      stateTimer,
      stateDuration,
      walkSpeed,
      dragVx,
      vy,
      isScaredJump,
      isHardThrow,
      awkwardPose,
      squash,
      rocketAnchorX,
      rocketAnchorY,
      ropeSwingAngle,
      rocketDetached,
      rocketDocX,
      rocketDocY,
      width: renderWidth,
      height: renderHeight,
      curScrollY: viewTopDocY,
      docX,
      docY,
      onSquashChange: (next) => {
        squash = next;
      },
      onRocketDetachedUpdate: (nextDocY, nextSwing, stillVisible) => {
        rocketDocY = nextDocY;
        ropeSwingAngle = nextSwing;
        rocketDetached = stillVisible;
      },
    });

    const screenX = docX + jitterX;
    const screenY = docY - curScrollY;

    if (grabHandleEl) {
      const onScreen =
        characterLayer !== "behind" &&
        characterLayer !== "loader" &&
        screenY >= -60 &&
        screenY <= height + 70 &&
        screenX >= -40 &&
        screenX <= width + 40;
      const handleY = isFixedOverlayMode ? screenY : docY;
      grabHandleEl.style.position = isFixedOverlayMode ? "fixed" : "absolute";
      grabHandleEl.style.transform = `translate3d(${screenX.toFixed(1)}px, ${handleY.toFixed(1)}px, 0)`;
      grabHandleEl.style.pointerEvents = onScreen ? "auto" : "none";
      grabHandleEl.style.cursor = mode === "DRAGGED" ? "grabbing" : "grab";
    }

    if (bubbleEl) {
      const showBubble = bubbleTimer > 0 && bubbleText.length > 0;
      if (showBubble) {
        const yHeadOff =
          mode === "DIZZY_STUNNED" || mode === "AWKWARD_LANDING" ? 40 : 58;
        const rawBubbleX =
          char.placard && char.placard.group.visible ? screenX - 20 : screenX;
        const clampedBubbleX = Math.max(66, Math.min(width - 66, rawBubbleX));
        const bubbleY = isFixedOverlayMode
          ? Math.max(46, screenY - yHeadOff)
          : Math.max(curScrollY + 46, docY - yHeadOff);
        bubbleEl.style.position = isFixedOverlayMode ? "fixed" : "absolute";
        bubbleEl.style.transform = `translate3d(${clampedBubbleX.toFixed(1)}px, ${bubbleY.toFixed(1)}px, 0) translate(-50%, -100%)`;
        bubbleEl.style.opacity = "1";
        const renderKey = `${bubbleText}|${bubbleTone}`;
        if (renderKey !== lastBubbleRenderKey) {
          lastBubbleRenderKey = renderKey;
          bubbleEl.textContent = bubbleText;
          if (bubbleTone === "pink") {
            bubbleEl.style.backgroundColor = "#4F46E5";
            bubbleEl.style.color = "#FFFFFF";
          } else if (bubbleTone === "cyan") {
            bubbleEl.style.backgroundColor = "#A5D8FF";
            bubbleEl.style.color = "#18181B";
          } else {
            bubbleEl.style.backgroundColor = "#FFE066";
            bubbleEl.style.color = "#18181B";
          }
        }
      } else if (lastBubbleRenderKey !== "") {
        lastBubbleRenderKey = "";
        bubbleEl.style.opacity = "0";
      }
    }

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  };

  syncCanvasPlacement(window.scrollY, true);
  rafId = requestAnimationFrame(animate);

  return () => {
    unsubTheme();
    dragBridgeRef.current = null;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", handleResize);
    window.visualViewport?.removeEventListener("resize", handleResize);
    window.removeEventListener("char:arena-hit", handleArenaHit);
    window.removeEventListener("pointermove", handleWindowPointerMove);
    window.removeEventListener("pointerup", handleWindowPointerUp);
    window.removeEventListener("pointercancel", handleWindowPointerUp);
    clearLean(currentEl);
    clearWallBend();
    clearDotStep();
    setCharacterLayer("normal");
    container.style.position = "";
    container.style.top = "";
    container.style.left = "";
    container.style.right = "";
    container.style.bottom = "";
    container.style.width = "";
    container.style.height = "";
    if (grabHandleEl) grabHandleEl.style.position = "";
    if (bubbleEl) bubbleEl.style.position = "";
    if (slicedBannerEl) delete slicedBannerEl.dataset.sliced;
    if (brokenFooterEl) delete brokenFooterEl.dataset.broken;
    char.shirtLogoTex.dispose();
    char.placard?.dispose();
    particles.forEach((p) => {
      scene.remove(p.mesh);
      p.mesh.geometry.dispose();
      (p.mesh.material as THREE.Material).dispose();
    });
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };
}
