import type * as THREE from "three";

export type CharacterBannerTone = "greet" | "alert";

export type CharacterProps = {
  enabled: boolean;
  bannerText?: string;
  bannerHeader?: string;
  bannerTone?: CharacterBannerTone;
  staticSit?: boolean;
  bannerOnlyOnInitialSit?: boolean;
};

export type CharacterPlacard = {
  group: THREE.Group;
  texture: THREE.CanvasTexture;
  updateContent: (text: string, header?: string, tone?: CharacterBannerTone) => void;
  setSideLayout: (enabled: boolean) => void;
  applyTheme: (dark: boolean) => void;
  dispose: () => void;
};

export type CharacterMode =
  | "IDLE"
  | "WALK_TO_EDGE"
  | "SLICE_RUN"
  | "SLICE_STRIKE"
  | "SLICE_DROP_THROUGH"
  | "FEAR_PEEK"
  | "TEETER_BALANCE"
  | "ANTICIPATION"
  | "SPRING_COMPRESS"
  | "JUMP_PHYSICS"
  | "LEDGE_GRAB"
  | "SLIP_LEDGE_GRAB"
  | "LEDGE_PULL_UP"
  | "CLIMB_DOWN_HANG"
  | "WALL_MOUNT_DOWN"
  | "WALL_SLIDE_DOWN"
  | "WALL_HOLD_PEEK"
  | "WALL_CLIMB_UP"
  | "STACK_SWAT_DROP"
  | "FALL_GRAVITY"
  | "MODAL_JUMP_BEHIND"
  | "MODAL_CLIMB_BEHIND"
  | "SIDEBAR_CLIMB_LEFT"
  | "SIDEBAR_HOP_THEME"
  | "SIDEBAR_WALK_THEME"
  | "LOADER_HOP"
  | "RUN_TO_GUTTER"
  | "GUTTER_HOP_OUT"
  | "GUTTER_FREEFALL"
  | "ROCKET_TETHER_ASCENT"
  | "ROCKET_SWING_LAUNCH"
  | "STUMBLE_RECOVER"
  | "AWKWARD_LANDING"
  | "CRASH_RECOVERY"
  | "DRAGGED"
  | "THROWN"
  | "WALL_SPLAT"
  | "DIZZY_STUNNED";

export type IdleVariant =
  | "BREATHE"
  | "SIT_EDGE"
  | "STRETCH"
  | "LOOK_AROUND"
  | "HOP_WARMUP";

export type Particle = {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
};

export type TextSample = {
  x: number;
  yOffset: number;
};

export type CharacterRig = {
  root: THREE.Group;
  pelvis: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftUpperArm: THREE.Group;
  leftForearm: THREE.Group;
  rightUpperArm: THREE.Group;
  rightForearm: THREE.Group;
  leftThigh: THREE.Group;
  leftShin: THREE.Group;
  rightThigh: THREE.Group;
  rightShin: THREE.Group;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  dizzyGroup: THREE.Group;
  shirtLogoTex: THREE.CanvasTexture;
  energyBlade: THREE.Group;
  placard: CharacterPlacard | null;
  shadow: THREE.Mesh;
  applyTheme: (dark: boolean) => void;
};

export type TetherRocket = {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  flame: THREE.Mesh;
  ropePivot: THREE.Group;
  rope: THREE.Mesh;
  applyTheme: (dark: boolean) => void;
};

export type SpringPad = {
  group: THREE.Group;
  coilGroup: THREE.Group;
  applyTheme: (dark: boolean) => void;
};

export type DragBridge = {
  onDown: (clientX: number, clientY: number) => void;
  onMove: (clientX: number, clientY: number) => void;
  onUp: (clientX: number, clientY: number) => void;
  updateBanner?: (text: string, header?: string, tone?: CharacterBannerTone) => void;
};

export const GRAVITY = 1720;
export const MAX_FALL_SPEED = 1040;
export const MAX_AIR_STEER_SPEED = 145;
export const ROCKET_ASCENT_SPEED = 470;
export const ROPE_LENGTH = 34;
export const MAX_JUMP_UP_Y = 145; // Max natural vertical jump height without Spring Pad / Wall Climb
