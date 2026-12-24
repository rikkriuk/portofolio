import { resolveApiBase } from "../content/apiBase";

export const PortfolioTelemetryType = {
  PORTFOLIO_VIEW: "PORTFOLIO_VIEW",
  RESUME_VIEW: "RESUME_VIEW",
  RESUME_DOWNLOAD: "RESUME_DOWNLOAD",
  LETTERS_PAGE_VIEW: "LETTERS_PAGE_VIEW",
} as const;

export type PortfolioTelemetryType =
  (typeof PortfolioTelemetryType)[keyof typeof PortfolioTelemetryType];

export function trackPortfolioEvent(
  type: PortfolioTelemetryType,
  extra: { path?: string; referrer?: string; lang?: string } = {},
): void {
  if (typeof window === "undefined") return;

  const sessionKey = `rikkriuk_telemetry_${type}`;
  try {
    if (
      type !== PortfolioTelemetryType.RESUME_DOWNLOAD &&
      window.sessionStorage.getItem(sessionKey)
    ) {
      return;
    }
    window.sessionStorage.setItem(sessionKey, "1");
  } catch {
    // sessionStorage unavailable (e.g. strict privacy mode); continue silently
  }

  const base = resolveApiBase();
  const url = base ? `${base}/v1/telemetry/visit` : "/v1/telemetry/visit";

  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type,
      path: extra.path || window.location.pathname,
      referrer: extra.referrer || undefined,
      lang: extra.lang || undefined,
    }),
    keepalive: true,
  }).catch(() => {
    // Telemetry is strictly best-effort and must never interrupt user experience
  });
}
