import { resolveApiBase } from "../../../content/apiBase";

export const LetterTheme = {
  ROSE_MOON: "rose-moon",
  MIDNIGHT_VINYL: "midnight-vinyl",
  BOTANICAL_ATELIER: "botanical-atelier",
} as const;

export type LetterTheme = (typeof LetterTheme)[keyof typeof LetterTheme];

export interface LetterPostmark {
  top: string;
  big: string;
  bottom: string;
}

export interface LetterSong {
  title: string;
  artist: string;
}

export interface LetterMoment {
  time: string | null;
  paragraphs: string[];
  isClosing?: boolean;
}

export interface LetterContentResponse {
  ok: boolean;
  theme?: LetterTheme;
  recipientName: string;
  title: string;
  kicker: string;
  stampText: string;
  closingSign: string;
  outroText: string;
  authorInitial: string;
  postmark: LetterPostmark;
  song: LetterSong | null;
  moments: LetterMoment[];
}

export interface VerifyLetterResult {
  status: number;
  ok: boolean;
  requiresCode?: boolean;
  nameValid?: boolean;
  token?: string;
  expiresInMinutes?: number;
  message?: string;
}

function getApiUrl(path: string): string {
  const base = resolveApiBase();
  return base ? `${base}${path}` : path;
}

export async function verifyLetterAccess(
  name: string,
  code?: string,
  slug = "default",
): Promise<VerifyLetterResult> {
  const body: { name: string; code?: string; slug: string } = { name, slug };
  if (code) body.code = code;

  const response = await fetch(getApiUrl("/v1/letters/verify"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as {
    ok?: boolean;
    requiresCode?: boolean;
    nameValid?: boolean;
    token?: string;
    expiresInMinutes?: number;
    message?: string | string[];
  };

  const msg = Array.isArray(data.message) ? data.message[0] : data.message;

  return {
    status: response.status,
    ok: response.ok && Boolean(data.ok),
    requiresCode: data.requiresCode,
    nameValid: data.nameValid,
    token: data.token,
    expiresInMinutes: data.expiresInMinutes,
    message: msg,
  };
}

export async function fetchPrivateLetterContent(
  token: string,
): Promise<LetterContentResponse> {
  const response = await fetch(getApiUrl("/v1/letters/content"), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err?.message || "Gagal memuat konten.");
  }
  return (await response.json()) as LetterContentResponse;
}

export async function fetchPrivateLetterAudioBlob(token: string): Promise<Blob> {
  const response = await fetch(getApiUrl("/v1/letters/audio"), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    throw new Error("Audio tidak tersedia.");
  }
  return response.blob();
}
