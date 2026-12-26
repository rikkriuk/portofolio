import * as THREE from "three";
import {
  ROPE_LENGTH,
  type CharacterMode,
  type IdleVariant,
  type CharacterRig,
  type TetherRocket,
} from "./types";

const tmpParentQuat = new THREE.Quaternion();
const tmpDesiredQuat = new THREE.Quaternion();
const tmpDesiredEuler = new THREE.Euler();

export type PoseFrameInput = {
  char: CharacterRig;
  tetherRocket: TetherRocket;
  mode: CharacterMode;
  idleVariant: IdleVariant;
  clock: number;
  dt: number;
  stateTimer: number;
  stateDuration: number;
  walkSpeed: number;
  dragVx: number;
  vy: number;
  isScaredJump: boolean;
  isHardThrow: boolean;
  awkwardPose: "L_RIGHT" | "L_LEFT";
  squash: number;
  rocketAnchorX: number;
  rocketAnchorY: number;
  ropeSwingAngle: number;
  rocketDetached: boolean;
  rocketDocX: number;
  rocketDocY: number;
  width: number;
  height: number;
  curScrollY: number;
  docX: number;
  docY: number;
  onSquashChange: (next: number) => void;
  onRocketDetachedUpdate: (nextDocY: number, nextSwing: number, hidden: boolean) => void;
};

export function updateCharacterAndRocketPose(input: PoseFrameInput): number {
  const {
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
    rocketAnchorX,
    rocketAnchorY,
    ropeSwingAngle,
    rocketDetached,
    rocketDocX,
    width,
    height,
    curScrollY,
    docX,
    docY,
  } = input;

  // Tether Rocket Visuals
  if (mode === "ROCKET_TETHER_ASCENT" || mode === "ROCKET_SWING_LAUNCH") {
    tetherRocket.group.visible = true;
    tetherRocket.ropePivot.visible = true;
    const rScreenY = rocketAnchorY - curScrollY;
    tetherRocket.group.position.set(rocketAnchorX - width / 2, height / 2 - rScreenY, 0);
    tetherRocket.bodyGroup.rotation.z = -ropeSwingAngle * 0.22;
    tetherRocket.ropePivot.rotation.z = ropeSwingAngle;
    tetherRocket.flame.scale.set(
      0.95 + Math.sin(clock * 40) * 0.25,
      0.95 + Math.cos(clock * 45) * 0.3,
      0.95
    );
  } else if (rocketDetached) {
    tetherRocket.group.visible = true;
    tetherRocket.ropePivot.visible = true;
    const nextRocketDocY = input.rocketDocY - 760 * dt;
    const nextSwing = ropeSwingAngle * 0.94;
    const rScreenY = nextRocketDocY - curScrollY;
    tetherRocket.group.position.set(rocketDocX - width / 2, height / 2 - rScreenY, 0);
    tetherRocket.bodyGroup.rotation.z = 0;
    tetherRocket.ropePivot.rotation.z = nextSwing + Math.sin(clock * 14) * 0.08;
    tetherRocket.flame.scale.set(1.15, 1.35, 1.15);
    const gone = rScreenY < -ROPE_LENGTH - 110;
    if (gone) {
      tetherRocket.group.visible = false;
    }
    input.onRocketDetachedUpdate(nextRocketDocY, nextSwing, !gone);
  } else {
    tetherRocket.group.visible = false;
  }

  const nextSquash = Math.max(0, input.squash - dt * 4.2);
  input.onSquashChange(nextSquash);
  char.energyBlade.visible = mode === "SLICE_RUN" || mode === "SLICE_STRIKE";

  let pelvisY = 18;
  let torsoTiltX = 0;
  let headTiltX = 0;
  let headYaw = 0;
  let lArmX = 0;
  let rArmX = 0;
  let lArmZ = 0.08;
  let rArmZ = -0.08;
  let lForearmX = -0.15;
  let rForearmX = -0.15;
  let lThighX = 0;
  let rThighX = 0;
  let lShinX = 0;
  let rShinX = 0;
  let scaleY = 1;
  let scaleXZ = 1;
  let shadowVisible = true;
  let shadowScale = 1;
  let jitterX = 0;

  if (mode === "DRAGGED") {
    const slowSwing = Math.sin(clock * 3.2);
    const lagX = Math.max(-0.35, Math.min(0.35, -dragVx * 0.0003));
    pelvisY = 23;
    torsoTiltX = 1.22 + slowSwing * 0.04;
    headTiltX = 0.85 + Math.sin(clock * 2.6) * 0.06;
    headYaw = lagX * 0.3;
    lArmX = -1.22 + slowSwing * 0.09;
    rArmX = -1.22 - slowSwing * 0.09;
    lForearmX = -0.05;
    rForearmX = -0.05;
    lArmZ = 0.14 + lagX * 0.25;
    rArmZ = -0.14 + lagX * 0.25;
    lThighX = 0.14 + slowSwing * 0.1;
    rThighX = 0.22 - slowSwing * 0.1;
    lShinX = 0.26;
    rShinX = 0.34;
    shadowVisible = false;
  } else if (
    mode === "AWKWARD_LANDING" ||
    mode === "CRASH_RECOVERY" ||
    mode === "DIZZY_STUNNED"
  ) {
    const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
    const recoverStart =
      mode === "DIZZY_STUNNED" ? 0.86 : mode === "CRASH_RECOVERY" ? 0.72 : 0.64;
    const upBlend = p > recoverStart ? (p - recoverStart) / (1 - recoverStart) : 0;
    const smoothUp = upBlend * upBlend * (3 - 2 * upBlend);
    const keep = 1 - smoothUp;
    const isDizzy = mode === "DIZZY_STUNNED";
    const woozy = isDizzy ? Math.sin(clock * 4.5) : 0;
    // Seated L-shape fall pose (body upright, straight legs extended flat; yaw faces L or mirrored L)
    pelvisY = 3.6 * keep + 18 * smoothUp;
    torsoTiltX = (-0.12 + woozy * 0.07) * keep;
    headTiltX = (isDizzy ? 0.28 + Math.cos(clock * 5) * 0.08 : 0.24) * keep;
    headYaw =
      ((awkwardPose === "L_RIGHT" ? -0.26 : 0.26) +
        Math.sin(clock * (isDizzy ? 6 : 11)) * (isDizzy ? 0.34 : 0.14)) *
      keep;
    lThighX = -1.56 * keep;
    rThighX = -1.5 * keep;
    lShinX = 0.04 * keep;
    rShinX = 0.03 * keep;
    lArmX = 0.58 * keep;
    rArmX = 0.66 * keep;
    lArmZ = 0.26 * keep + 0.08 * smoothUp;
    rArmZ = -0.26 * keep - 0.08 * smoothUp;
    lForearmX = -0.32 * keep - 0.15 * smoothUp;
    rForearmX = -0.32 * keep - 0.15 * smoothUp;
  } else if (mode === "WALL_SPLAT") {
    pelvisY = 18;
    scaleY = 0.84;
    scaleXZ = 1.24;
    torsoTiltX = 0.08;
    lArmX = -1.65;
    rArmX = -1.65;
    lArmZ = 1.05;
    rArmZ = -1.05;
    lThighX = -0.35;
    rThighX = 0.25;
    lShinX = 0.45;
    rShinX = 0.55;
    jitterX = Math.sin(clock * 55) * 1.4;
    shadowVisible = false;
  } else if (mode === "THROWN") {
    const flail = Math.sin(clock * 28);
    torsoTiltX = isHardThrow ? 0.25 : 0.1;
    headTiltX = 0.32;
    lArmX = isHardThrow ? -1.8 + flail * 0.9 : -2.3 + flail * 0.3;
    rArmX = isHardThrow ? -1.8 - flail * 0.9 : -2.3 - flail * 0.3;
    lArmZ = isHardThrow ? 0.85 : 0.48;
    rArmZ = isHardThrow ? -0.85 : -0.48;
    lThighX = isHardThrow ? -0.5 + flail * 0.5 : -0.3 + flail * 0.25;
    rThighX = isHardThrow ? 0.5 - flail * 0.5 : -0.3 - flail * 0.25;
    lShinX = 0.7;
    rShinX = 0.7;
    shadowVisible = false;
  } else if (mode === "TEETER_BALANCE") {
    const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
    if (p < 0.72) {
      pelvisY = 16.8 + Math.sin(clock * 26) * 0.7;
      torsoTiltX = 0.64 + Math.sin(clock * 20) * 0.14;
      headTiltX = 0.45;
      lArmX = -clock * 15.5;
      rArmX = -clock * 15.5 + Math.PI;
      lArmZ = 0.32;
      rArmZ = -0.32;
      lThighX = -0.25;
      rThighX = 0.75 + Math.sin(clock * 16) * 0.28;
      lShinX = 0.35;
      rShinX = 0.8;
      jitterX = Math.sin(clock * 44) * 1.2;
    } else {
      const recT = (p - 0.72) / 0.28;
      pelvisY = 17 + recT * 1.0;
      torsoTiltX = 0.35 * (1 - recT);
      headYaw = Math.sin(recT * Math.PI * 2) * 0.35;
      rArmX = -2.1 * (1 - recT);
      rForearmX = -1.2 * (1 - recT);
    }
  } else if (mode === "STUMBLE_RECOVER") {
    const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
    const kneel = Math.sin(p * Math.PI);
    pelvisY = 18 - kneel * 6.5;
    torsoTiltX = kneel * 0.48;
    lThighX = -kneel * 1.15;
    lShinX = kneel * 1.45;
    rThighX = kneel * 0.45;
    rShinX = kneel * 1.25;
    lArmZ = 0.08 + kneel * 0.72;
    rArmZ = -0.08 - kneel * 0.72;
    lArmX = -kneel * 0.5;
    rArmX = -kneel * 0.5;
  } else if (
    mode === "WALK_TO_EDGE" ||
    mode === "SIDEBAR_WALK_THEME" ||
    mode === "SLICE_RUN" ||
    mode === "RUN_TO_GUTTER"
  ) {
    const isRun =
      mode === "SLICE_RUN" ||
      mode === "RUN_TO_GUTTER" ||
      mode === "SIDEBAR_WALK_THEME" ||
      walkSpeed > 230;
    const freq = isRun ? 19 : 11;
    const amp = isRun ? 0.88 : 0.55;
    const phase = clock * freq;
    const swing = Math.sin(phase);

    pelvisY = 18 + Math.abs(Math.cos(phase)) * (isRun ? 3.8 : 1.8);
    torsoTiltX = isRun ? 0.28 : 0.1;
    lThighX = swing * amp;
    rThighX = -swing * amp;
    lShinX = Math.max(0, -swing) * (isRun ? 1.15 : 0.65);
    rShinX = Math.max(0, swing) * (isRun ? 1.15 : 0.65);
    lArmX = -swing * (amp * 0.85);
    rArmX = mode === "SLICE_RUN" ? 0.45 : swing * (amp * 0.85);
    lForearmX = isRun ? -1.1 : -0.45;
    rForearmX = mode === "SLICE_RUN" ? -0.9 : isRun ? -1.1 : -0.45;
  } else if (mode === "SLICE_STRIKE") {
    const p = Math.min(1, stateTimer / stateDuration);
    pelvisY = 18 + Math.sin(p * Math.PI) * 14;
    torsoTiltX = 0.35;
    rArmX = -2.5 + p * 3.3;
    rForearmX = -0.2;
    lArmX = 0.55;
    lThighX = -0.45;
    rThighX = 0.25;
    lShinX = 0.7;
    rShinX = 0.5;
  } else if (mode === "FEAR_PEEK") {
    pelvisY = 16.5;
    torsoTiltX = 0.28;
    headTiltX = 0.42;
    headYaw = Math.sin(clock * 14) * 0.18;
    lThighX = -0.35;
    rThighX = -0.35;
    lShinX = 0.6;
    rShinX = 0.6;
    lArmZ = 0.72 + Math.sin(clock * 32) * 0.08;
    rArmZ = -0.72 - Math.sin(clock * 32) * 0.08;
    jitterX = Math.sin(clock * 46) * 1.1;
  } else if (mode === "ANTICIPATION" || mode === "SPRING_COMPRESS") {
    const p = Math.min(1, stateTimer / stateDuration);
    pelvisY = 18 - p * 5.6;
    scaleY = 1 - p * 0.18;
    scaleXZ = 1 + p * 0.11;
    torsoTiltX = 0.28 * p;
    lThighX = -0.8 * p;
    rThighX = -0.8 * p;
    lShinX = 1.3 * p;
    rShinX = 1.3 * p;
    lArmX = 0.9 * p;
    rArmX = 0.9 * p;
  } else if (mode === "STACK_SWAT_DROP") {
    const swat = Math.sin(clock * 26);
    torsoTiltX = 0.22;
    headTiltX = 0.32;
    lArmX = -1.6 + swat * 1.1;
    rArmX = -1.6 - swat * 1.1;
    lArmZ = 0.65;
    rArmZ = -0.65;
    lForearmX = -0.4;
    rForearmX = -0.4;
    lThighX = -0.45 + swat * 0.45;
    rThighX = -0.45 - swat * 0.45;
    lShinX = 0.75;
    rShinX = 0.65;
    shadowVisible = false;
  } else if (mode === "WALL_MOUNT_DOWN") {
    const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
    pelvisY = 14 + p * 4;
    torsoTiltX = 0.48 * (1 - p) + 0.1 * p;
    headTiltX = 0.35;
    lArmX = -0.75 * (1 - p) - 2.15 * p;
    rArmX = -0.75 * (1 - p) - 1.85 * p;
    lForearmX = -0.45 - 0.2 * p;
    rForearmX = -0.45 - 0.2 * p;
    lThighX = -0.25 - 0.3 * p;
    rThighX = -0.25 * p;
    lShinX = 0.3 + 0.6 * p;
    rShinX = 0.2 + 0.4 * p;
    shadowVisible = p < 0.25;
  } else if (mode === "WALL_SLIDE_DOWN") {
    torsoTiltX = 0.1;
    headTiltX = 0.3;
    lArmX = -2.15;
    rArmX = -1.85;
    lForearmX = -0.65;
    rForearmX = -0.65;
    lThighX = -0.55;
    rThighX = -0.25;
    lShinX = 0.9;
    rShinX = 0.6;
    shadowVisible = false;
  } else if (mode === "WALL_HOLD_PEEK") {
    torsoTiltX = 0.14;
    headTiltX = 0.45;
    lArmX = -2.15;
    rArmX = -2.15;
    lForearmX = -0.65;
    rForearmX = -0.65;
    lThighX = -0.6;
    rThighX = -0.3;
    lShinX = 1.0;
    rShinX = 0.7;
    shadowVisible = false;
  } else if (
    mode === "WALL_CLIMB_UP" ||
    mode === "MODAL_CLIMB_BEHIND" ||
    mode === "SIDEBAR_CLIMB_LEFT"
  ) {
    const p = Math.min(1, stateTimer / Math.max(0.01, stateDuration));
    if (mode === "SIDEBAR_CLIMB_LEFT" && p < 0.55) {
      // Airborne leap toward the left edge of the sidebar before grabbing and climbing
      const isAscending = vy < 0;
      torsoTiltX = isAscending ? -0.1 : 0.14;
      lArmX = isAscending ? -2.3 : -1.2;
      rArmX = isAscending ? -1.9 : -1.4;
      lForearmX = -0.4;
      rForearmX = -0.4;
      lThighX = isAscending ? -0.55 : -0.25;
      rThighX = isAscending ? 0.25 : -0.45;
      lShinX = 0.7;
      rShinX = 0.55;
      shadowScale = 0.45;
    } else {
      const climb = Math.sin(clock * 15);
      torsoTiltX = 0.16;
      headTiltX = -0.24;
      lArmX = -2.15 + climb * 0.62;
      rArmX = -2.15 - climb * 0.62;
      lForearmX = -0.68;
      rForearmX = -0.68;
      lThighX = -0.45 - climb * 0.52;
      rThighX = -0.45 + climb * 0.52;
      lShinX = 0.9;
      rShinX = 0.9;
      shadowVisible = false;
    }
  } else if (mode === "LEDGE_GRAB" || mode === "SLIP_LEDGE_GRAB") {
    const isSlipping = mode === "SLIP_LEDGE_GRAB";
    const kick = Math.sin(clock * (isSlipping ? 30 : 20));
    torsoTiltX = -0.05;
    headTiltX = -0.3;
    lArmX = -2.95;
    rArmX = -2.95;
    lForearmX = -0.25;
    rForearmX = -0.25;
    lThighX = 0.2 + kick * (isSlipping ? 0.55 : 0.35);
    rThighX = 0.2 - kick * (isSlipping ? 0.55 : 0.35);
    lShinX = 0.55;
    rShinX = 0.65;
    if (isSlipping) jitterX = Math.sin(clock * 45) * 1.8;
    shadowVisible = false;
  } else if (mode === "LEDGE_PULL_UP") {
    const p = Math.min(1, stateTimer / stateDuration);
    lArmX = -2.9 * (1 - p) - 0.35 * p;
    rArmX = -2.9 * (1 - p) - 0.35 * p;
    lForearmX = -0.8 * Math.sin(p * Math.PI);
    rForearmX = -0.8 * Math.sin(p * Math.PI);
    torsoTiltX = 0.45 * Math.sin(p * Math.PI);
    lThighX = -1.1 * Math.sin(p * Math.PI);
    rThighX = -0.5 * Math.sin(p * Math.PI);
    lShinX = 1.3 * Math.sin(p * Math.PI);
    shadowVisible = p > 0.65;
  } else if (mode === "CLIMB_DOWN_HANG") {
    const shimmy = Math.sin(clock * 14);
    const climbP = Math.min(1, stateTimer / Math.max(0.01, stateDuration * 0.48));
    pelvisY = 12 + climbP * 6;
    torsoTiltX = 0.55 * (1 - climbP) - 0.06 * climbP;
    headTiltX = 0.25 * (1 - climbP) - 0.25 * climbP;
    lArmX = -0.65 * (1 - climbP) + (-2.85 + shimmy * 0.12) * climbP;
    rArmX = -0.65 * (1 - climbP) + (-2.85 - shimmy * 0.12) * climbP;
    lForearmX = -0.45 * (1 - climbP) - 0.35 * climbP;
    rForearmX = -0.45 * (1 - climbP) - 0.35 * climbP;
    lThighX = -0.35 * (1 - climbP) + (0.18 + shimmy * 0.14) * climbP;
    rThighX = -0.35 * (1 - climbP) + (0.18 - shimmy * 0.14) * climbP;
    lShinX = 0.35;
    rShinX = 0.45;
    shadowVisible = climbP < 0.2;
  } else if (mode === "GUTTER_FREEFALL") {
    const wind = Math.sin(clock * 24);
    torsoTiltX = 0.14;
    headTiltX = 0.35;
    lArmX = -2.4 + wind * 0.32;
    rArmX = -2.4 - wind * 0.32;
    lArmZ = 0.58;
    rArmZ = -0.58;
    lThighX = -0.25 + wind * 0.25;
    rThighX = -0.25 - wind * 0.25;
    lShinX = 0.45;
    rShinX = 0.55;
    shadowVisible = false;
  } else if (mode === "SLICE_DROP_THROUGH") {
    torsoTiltX = 0.25;
    headTiltX = 0.25;
    lArmX = -2.1;
    rArmX = -2.1;
    lArmZ = 0.35;
    rArmZ = -0.35;
    lThighX = -0.45;
    rThighX = -0.25;
    lShinX = 0.7;
    rShinX = 0.6;
    shadowVisible = false;
  } else if (
    mode === "JUMP_PHYSICS" ||
    mode === "MODAL_JUMP_BEHIND" ||
    mode === "SIDEBAR_HOP_THEME" ||
    mode === "FALL_GRAVITY" ||
    mode === "GUTTER_HOP_OUT" ||
    (mode === "LOADER_HOP" && vy !== 0)
  ) {
    const isAscending = vy < 0;
    if (isScaredJump) {
      lArmX = -2.2 + Math.sin(clock * 28) * 0.55;
      rArmX = -2.2 - Math.sin(clock * 28) * 0.55;
      lArmZ = 0.45;
      rArmZ = -0.45;
      lThighX = -0.5 + Math.sin(clock * 24) * 0.3;
      rThighX = -0.3 - Math.sin(clock * 24) * 0.3;
      lShinX = 0.85;
      rShinX = 0.7;
      headTiltX = 0.3;
    } else {
      torsoTiltX = isAscending ? -0.1 : 0.15;
      lArmX = isAscending ? -2.3 : -1.2;
      rArmX = isAscending ? -1.9 : -1.4;
      lForearmX = -0.4;
      rForearmX = -0.4;
      lThighX = isAscending ? -0.55 : -0.25;
      rThighX = isAscending ? 0.25 : -0.45;
      lShinX = 0.7;
      rShinX = 0.55;
    }
    shadowScale = 0.45;
  } else if (mode === "ROCKET_TETHER_ASCENT" || mode === "ROCKET_SWING_LAUNCH") {
    const sway = Math.sin(clock * 7);
    torsoTiltX = -0.05;
    headTiltX = -0.28;
    lArmX = -2.9;
    rArmX = -2.9;
    lForearmX = -0.25;
    rForearmX = -0.25;
    lThighX = 0.2 + sway * 0.14;
    rThighX = 0.1 - sway * 0.14;
    lShinX = 0.45;
    rShinX = 0.35;
    shadowVisible = false;
  } else {
    if (idleVariant === "SIT_EDGE") {
      const kick = Math.sin(clock * 4.4);
      pelvisY = 0.8;
      torsoTiltX = -0.05;
      lThighX = -1.42 + kick * 0.1;
      rThighX = -1.42 - kick * 0.1;
      lShinX = 0.92 + kick * 0.52;
      rShinX = 0.92 - kick * 0.52;
      lArmX = 0.18;
      rArmX = 0.18;
      lArmZ = 0.28;
      rArmZ = -0.28;
      headYaw = Math.sin(clock * 1.1) * 0.22;
    } else if (idleVariant === "STRETCH") {
      const s = Math.sin(clock * 2.4) * 0.5 + 0.5;
      pelvisY = 18 + s * 1.4;
      lArmX = -2.4 * s;
      rArmX = -2.4 * s;
      lArmZ = 0.25 * s;
      rArmZ = -0.25 * s;
      headTiltX = -0.18 * s;
    } else if (idleVariant === "LOOK_AROUND") {
      pelvisY = 17.6;
      torsoTiltX = 0.14;
      headYaw = Math.sin(clock * 2.1) * 0.75;
      headTiltX = 0.16;
      rArmX = -2.2;
      rForearmX = -1.45;
      lArmX = 0.18;
    } else if (idleVariant === "HOP_WARMUP") {
      const hop = Math.abs(Math.sin(clock * 7.2));
      pelvisY = 18 + hop * 5.2;
      torsoTiltX = 0.12;
      lArmX = -0.85;
      rArmX = -0.85;
      lForearmX = -1.35;
      rForearmX = -1.35;
      lThighX = -hop * 0.28;
      rThighX = -hop * 0.28;
      lShinX = hop * 0.52;
      rShinX = hop * 0.52;
      shadowScale = 1 - hop * 0.28;
    } else {
      pelvisY = 18 - nextSquash * 4.5 + Math.sin(clock * 2.8) * 0.8;
      scaleY = 1 - nextSquash * 0.22;
      scaleXZ = 1 + nextSquash * 0.14;
      headYaw = Math.sin(clock * 0.9) * 0.18;
      lArmX = Math.sin(clock * 2.2) * 0.06;
      rArmX = -Math.sin(clock * 2.2) * 0.06;
    }
  }

  char.pelvis.position.y = pelvisY;
  char.pelvis.scale.set(scaleXZ, scaleY, scaleXZ);
  char.torsoGroup.rotation.x = torsoTiltX;
  char.torsoGroup.rotation.y = 0;
  char.headGroup.rotation.x = headTiltX;
  char.headGroup.rotation.y = headYaw;

  const isClimbingOrBladeMode =
    mode === "LEDGE_GRAB" ||
    mode === "SLIP_LEDGE_GRAB" ||
    mode === "LEDGE_PULL_UP" ||
    mode === "CLIMB_DOWN_HANG" ||
    mode === "WALL_MOUNT_DOWN" ||
    mode === "WALL_SLIDE_DOWN" ||
    mode === "WALL_HOLD_PEEK" ||
    mode === "WALL_CLIMB_UP" ||
    mode === "MODAL_CLIMB_BEHIND" ||
    mode === "SIDEBAR_CLIMB_LEFT" ||
    mode === "SIDEBAR_WALK_THEME" ||
    mode === "ROCKET_TETHER_ASCENT" ||
    mode === "ROCKET_SWING_LAUNCH" ||
    mode === "SLICE_RUN" ||
    mode === "SLICE_STRIKE" ||
    mode === "WALL_SPLAT";

  if (char.placard && char.placard.group.visible && !isClimbingOrBladeMode) {
    const isMoving =
      mode === "WALK_TO_EDGE" ||
      mode === "RUN_TO_GUTTER" ||
      mode === "JUMP_PHYSICS" ||
      mode === "FALL_GRAVITY" ||
      mode === "DRAGGED" ||
      mode === "THROWN";
    const wave = Math.sin(clock * (isMoving ? 9.5 : 3.4));
    rArmX = -1.12 + wave * (isMoving ? 0.16 : 0.08);
    rArmZ = -0.42 - Math.abs(wave) * 0.05;
    rForearmX = -0.52;
  }

  char.leftUpperArm.rotation.set(lArmX, 0, lArmZ);
  char.rightUpperArm.rotation.set(rArmX, 0, rArmZ);
  char.leftForearm.rotation.x = lForearmX;
  char.rightForearm.rotation.x = rForearmX;
  char.leftThigh.rotation.x = lThighX;
  char.rightThigh.rotation.x = rThighX;
  char.leftShin.rotation.x = lShinX;
  char.rightShin.rotation.x = rShinX;
  char.shadow.visible = shadowVisible;
  char.shadow.scale.setScalar(shadowScale);

  const showDizzyStars =
    mode === "DIZZY_STUNNED" ||
    mode === "CRASH_RECOVERY" ||
    mode === "WALL_SPLAT";
  char.dizzyGroup.visible = showDizzyStars;
  if (showDizzyStars) {
    char.dizzyGroup.rotation.y = clock * 5.4;
  }

  const blinkCycle = clock % 4.1;
  const isWideEyed =
    mode === "THROWN" ||
    mode === "TEETER_BALANCE" ||
    mode === "WALL_SPLAT" ||
    mode === "AWKWARD_LANDING";
  const isDizzySquint = mode === "DIZZY_STUNNED" || mode === "CRASH_RECOVERY";
  const eyeScaleY = isWideEyed
    ? 1.32
    : isDizzySquint
      ? 0.42
      : blinkCycle > 3.96
        ? 0.12
        : 1;
  char.leftEye.scale.y = eyeScaleY;
  char.rightEye.scale.y = eyeScaleY;

  const screenX = docX + jitterX;
  const screenY = docY - curScrollY;
  char.root.position.set(screenX - width / 2, height / 2 - screenY, 0);

  if (char.placard && char.placard.group.visible) {
    char.root.updateMatrixWorld(true);
    char.rightForearm.getWorldQuaternion(tmpParentQuat);
    const rawCounterYaw = Math.max(
      -0.28,
      Math.min(0.28, -char.root.rotation.y * 0.22 + Math.sin(clock * 2.2) * 0.08)
    );
    const playfulRoll =
      mode === "DIZZY_STUNNED" ||
      mode === "AWKWARD_LANDING" ||
      mode === "CRASH_RECOVERY"
        ? 0.26 + Math.sin(clock * 8) * 0.08
        : mode === "THROWN" || mode === "DRAGGED"
          ? Math.sin(clock * 14) * 0.18
          : Math.sin(clock * 3.4) * 0.05;
    tmpDesiredEuler.set(-0.03, rawCounterYaw, playfulRoll);
    tmpDesiredQuat.setFromEuler(tmpDesiredEuler);
    char.placard.group.quaternion
      .copy(tmpParentQuat)
      .invert()
      .multiply(tmpDesiredQuat);
  }

  return jitterX;
}
