import { useSyncExternalStore } from "react";

export type ToastVariant = "success" | "error" | "info";

export type ToastItem = {
  id: string;
  type: ToastVariant;
  title: string;
  message?: string;
};

type ShowToastInput = {
  type?: ToastVariant;
  title: string;
  message?: string;
  durationMs?: number;
};

const MAX_VISIBLE_TOASTS = 4;
const DEFAULT_DURATION_MS = 4500;
const SERVER_SNAPSHOT: ToastItem[] = [];

let toasts: ToastItem[] = [];
let toastCounter = 0;
const listeners = new Set<() => void>();
const timers = new Map<string, number>();

function notify() {
  listeners.forEach((cb) => cb());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ToastItem[] {
  return toasts;
}

function getServerSnapshot(): ToastItem[] {
  return SERVER_SNAPSHOT;
}

export function dismissToast(id: string): void {
  const timerId = timers.get(id);
  if (timerId !== undefined) {
    if (typeof window !== "undefined") {
      window.clearTimeout(timerId);
    }
    timers.delete(id);
  }
  const next = toasts.filter((t) => t.id !== id);
  if (next.length !== toasts.length) {
    toasts = next;
    notify();
  }
}

export function showToast(input: ShowToastInput): string {
  toastCounter += 1;
  const id = `toast-${toastCounter}-${Date.now()}`;
  const item: ToastItem = {
    id,
    type: input.type ?? "info",
    title: input.title,
    message: input.message,
  };

  const next = [...toasts, item];
  while (next.length > MAX_VISIBLE_TOASTS) {
    const removed = next.shift();
    if (removed) {
      const removedTimer = timers.get(removed.id);
      if (removedTimer !== undefined && typeof window !== "undefined") {
        window.clearTimeout(removedTimer);
      }
      if (removedTimer !== undefined) {
        timers.delete(removed.id);
      }
    }
  }
  toasts = next;
  notify();

  if (typeof window !== "undefined") {
    const duration = input.durationMs ?? DEFAULT_DURATION_MS;
    if (duration > 0) {
      const timerId = window.setTimeout(() => {
        dismissToast(id);
      }, duration);
      timers.set(id, timerId);
    }
  }

  return id;
}

export function useToasts(): ToastItem[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
