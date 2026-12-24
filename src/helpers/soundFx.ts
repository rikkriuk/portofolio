import { useSyncExternalStore } from "react";
import cardSoundUrl from "../assets/sounds/card.wav";
import clickSoundUrl from "../assets/sounds/click.wav";
import closeSoundUrl from "../assets/sounds/close.wav";
import crackSoundUrl from "../assets/sounds/crack.wav";
import dizzySoundUrl from "../assets/sounds/dizzy.wav";
import sliceSoundUrl from "../assets/sounds/slice.wav";
import toggleSoundUrl from "../assets/sounds/toggle.wav";
import wallSoundUrl from "../assets/sounds/wall.wav";

export type ActionSoundKind =
  | "click"
  | "card"
  | "toggle"
  | "close"
  | "wall"
  | "crack"
  | "dizzy"
  | "slice";

const SOUND_URLS: Record<ActionSoundKind, string> = {
  click: clickSoundUrl,
  card: cardSoundUrl,
  toggle: toggleSoundUrl,
  close: closeSoundUrl,
  wall: wallSoundUrl,
  crack: crackSoundUrl,
  dizzy: dizzySoundUrl,
  slice: sliceSoundUrl,
};

const SOUND_GAINS: Record<ActionSoundKind, number> = {
  click: 0.56,
  card: 0.58,
  toggle: 0.5,
  close: 0.5,
  wall: 0.68,
  crack: 0.72,
  dizzy: 0.7,
  slice: 0.72,
};

const ACTION_SELECTOR = 'button, a[href], [role="button"], [data-sound]';
const PLAY_THROTTLE_MS = 28;
const SOUND_STORAGE_KEY = "portfolio_sound_v1";

let soundEnabled = true;
const soundListeners = new Set<() => void>();

export function hydrateSoundPreference(): void {
  if (typeof window === "undefined") return;
  try {
    const resolved = window.localStorage.getItem(SOUND_STORAGE_KEY) !== "false";
    if (resolved !== soundEnabled) {
      soundEnabled = resolved;
      notifySoundChange();
    }
  } catch {
    // Ignore storage errors
  }
}

function notifySoundChange(): void {
  soundListeners.forEach((cb) => cb());
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function subscribeSoundEnabled(listener: () => void): () => void {
  soundListeners.add(listener);
  return () => {
    soundListeners.delete(listener);
  };
}

export function setSoundEnabled(next: boolean): void {
  if (soundEnabled === next) return;
  soundEnabled = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SOUND_STORAGE_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
  }
  if (next) {
    warmUpActionAudio();
  }
  notifySoundChange();
}

export function useSoundEnabled() {
  const enabled = useSyncExternalStore(
    subscribeSoundEnabled,
    isSoundEnabled,
    () => true,
  );
  return {
    soundEnabled: enabled,
    setSoundEnabled,
    toggleSoundEnabled: () => setSoundEnabled(!soundEnabled),
  };
}

let audioCtx: AudioContext | null = null;
let decodePromise: Promise<void> | null = null;

const lastPlayedByKind = new Map<ActionSoundKind, number>();
const decodedBuffers = new Map<ActionSoundKind, AudioBuffer>();
const fallbackAudio = new Map<ActionSoundKind, HTMLAudioElement>();

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtxCtor =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtxCtor) return null;
    audioCtx = new AudioCtxCtor();
  }
  return audioCtx;
}

function ensureFallbackPreloaded(): void {
  if (typeof Audio === "undefined" || fallbackAudio.size > 0) return;
  (Object.keys(SOUND_URLS) as ActionSoundKind[]).forEach((kind) => {
    const audio = new Audio(SOUND_URLS[kind]);
    audio.preload = "auto";
    audio.volume = SOUND_GAINS[kind];
    fallbackAudio.set(kind, audio);
  });
}

function preloadDecodedBuffers(): void {
  const ctx = getAudioContext();
  if (!ctx || decodePromise) return;

  decodePromise = Promise.all(
    (Object.keys(SOUND_URLS) as ActionSoundKind[]).map(async (kind) => {
      try {
        const res = await fetch(SOUND_URLS[kind]);
        if (!res.ok) return;
        const raw = await res.arrayBuffer();
        const buffer = await ctx.decodeAudioData(raw);
        decodedBuffers.set(kind, buffer);
      } catch {
        // Fallback HTMLAudioElement remains available
      }
    }),
  ).then(() => undefined);
}

export function warmUpActionAudio(): void {
  ensureFallbackPreloaded();
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume().catch(() => undefined);
  }
  preloadDecodedBuffers();
}

export function playActionSound(
  kind: ActionSoundKind = "click",
  gainScale = 1,
): void {
  if (typeof window === "undefined" || !soundEnabled) return;
  const now = performance.now();
  const prevAt = lastPlayedByKind.get(kind) ?? 0;
  if (now - prevAt < PLAY_THROTTLE_MS) return;
  lastPlayedByKind.set(kind, now);

  const effectiveGain = Math.max(
    0,
    Math.min(1, SOUND_GAINS[kind] * gainScale),
  );

  ensureFallbackPreloaded();
  const ctx = getAudioContext();
  if (ctx) {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => undefined);
    }
    preloadDecodedBuffers();

    const buffer = decodedBuffers.get(kind);
    if (buffer) {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      gain.gain.value = effectiveGain;
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);
      return;
    }
  }

  const baseAudio = fallbackAudio.get(kind);
  if (baseAudio) {
    const instance = baseAudio.cloneNode(true) as HTMLAudioElement;
    instance.volume = effectiveGain;
    void instance.play().catch(() => undefined);
  }
}

function findActionableTarget(rawTarget: EventTarget | null): HTMLElement | null {
  if (!(rawTarget instanceof Element)) return null;
  const el = rawTarget.closest<HTMLElement>(ACTION_SELECTOR);
  if (!el) return null;
  if (el.dataset.sound === "none") return null;
  if (el.getAttribute("aria-disabled") === "true") return null;
  if (el instanceof HTMLButtonElement && el.disabled) return null;
  return el;
}

function resolveSoundKind(el: HTMLElement): ActionSoundKind {
  const explicit = el.dataset.sound;
  if (
    explicit === "click" ||
    explicit === "card" ||
    explicit === "toggle" ||
    explicit === "close"
  ) {
    return explicit;
  }
  if (el.getAttribute("role") === "switch") {
    return "toggle";
  }
  return "click";
}

export function installActionSoundEffects(): () => void {
  if (typeof document === "undefined") return () => {};

  const handleWarmup = () => {
    warmUpActionAudio();
  };

  const handleClick = (event: MouseEvent) => {
    const target = findActionableTarget(event.target);
    if (!target) return;
    playActionSound(resolveSoundKind(target));
  };

  document.addEventListener("pointerdown", handleWarmup, {
    capture: true,
    passive: true,
    once: true,
  });
  document.addEventListener("keydown", handleWarmup, {
    capture: true,
    passive: true,
    once: true,
  });
  document.addEventListener("click", handleClick, {
    capture: true,
    passive: true,
  });

  return () => {
    document.removeEventListener("pointerdown", handleWarmup, true);
    document.removeEventListener("keydown", handleWarmup, true);
    document.removeEventListener("click", handleClick, true);
  };
}
