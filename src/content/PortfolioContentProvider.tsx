import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { applyCmsDictionaryPatch } from "../lang";
import { resolveApiBase } from "./apiBase";
import { fetchPublicPortfolioPayload } from "./portfolioFetcher";
import {
  PortfolioContentContext,
  type PortfolioPublicPayload,
} from "./PortfolioContentContext";

type PortfolioContentProviderProps = {
  children: ReactNode;
  initialData?: PortfolioPublicPayload | null;
  initialError?: string | null;
};

export const PortfolioContentProvider = ({
  children,
  initialData = null,
  initialError = null,
}: PortfolioContentProviderProps) => {
  const apiBase = resolveApiBase();
  const [cms, setCms] = useState<PortfolioPublicPayload | null>(() => {
    if (initialData?.profile) {
      applyCmsDictionaryPatch(initialData.profile, { silent: true });
    }
    return initialData;
  });
  const [loading, setLoading] = useState<boolean>(
    !initialData && !initialError && Boolean(apiBase),
  );
  const [error, setError] = useState<string | null>(
    initialData
      ? null
      : initialError ?? (apiBase ? null : "VITE_API_URL belum dikonfigurasi."),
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
    if (attempt === 0 && initialData) return;

    const controller = new AbortController();

    fetchPublicPortfolioPayload(apiBase, controller.signal)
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
  }, [apiBase, attempt, initialData]);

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
