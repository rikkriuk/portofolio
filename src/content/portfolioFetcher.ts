import type { PortfolioPublicPayload } from "./PortfolioContentContext";

export async function fetchPublicPortfolioPayload(
  apiBase: string,
  signal?: AbortSignal,
): Promise<PortfolioPublicPayload> {
  if (!apiBase) {
    throw new Error("VITE_API_URL belum dikonfigurasi.");
  }

  const res = await fetch(`${apiBase}/v1/public/portfolio`, { signal });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as PortfolioPublicPayload;
}
