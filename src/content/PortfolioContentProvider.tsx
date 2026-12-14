import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { applyCmsDictionaryPatch } from "../lang";
import { resolveApiBase } from "./apiBase";
import {
  PortfolioContentContext,
  type PortfolioPublicPayload,
} from "./PortfolioContentContext";

export const PortfolioContentProvider = ({ children }: { children: ReactNode }) => {
  const apiBase = resolveApiBase();
  const [cms, setCms] = useState<PortfolioPublicPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(apiBase));
  const [error, setError] = useState<string | null>(
    apiBase ? null : "VITE_API_URL belum dikonfigurasi.",
  );
  const [attempt, setAttempt] = useState(0);

  const reload = useCallback(() => {
    if (!apiBase) return;
    setError(null);
    setLoading(true);
    setAttempt((prev) => prev + 1);
  }, [apiBase]);

  useEffect(() => {
    if (!apiBase) return;

    const controller = new AbortController();

    fetch(`${apiBase}/v1/public/portfolio`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as PortfolioPublicPayload;
      })
      .then((data) => {
        if (data.profile) {
          applyCmsDictionaryPatch(data.profile);
        }
        setCms(data);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memuat konten portofolio dari server.",
        );
        setLoading(false);
      });

    return () => controller.abort();
  }, [apiBase, attempt]);

  const value = useMemo(
    () => ({
      cms,
      isLoadedFromCms: Boolean(cms),
      loading,
      error,
      reload,
    }),
    [cms, loading, error, reload],
  );

  return (
    <PortfolioContentContext.Provider value={value}>
      {children}
    </PortfolioContentContext.Provider>
  );
};
