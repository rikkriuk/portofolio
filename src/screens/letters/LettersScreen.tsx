import { Suspense, lazy, useEffect, useState } from "react";
import AppButton from "../../components/AppButton";
import {
  PortfolioTelemetryType,
  trackPortfolioEvent,
} from "../../helpers/telemetry";
import {
  LetterTheme,
  fetchPrivateLetterContent,
  type LetterContentResponse,
} from "./api/letterApi";
import LetterGate from "./components/LetterGate";

const RoseMoonView = lazy(() => import("./themes/rose-moon/RoseMoonView"));
const MidnightVinylView = lazy(
  () => import("./themes/midnight-vinyl/MidnightVinylView"),
);
const BotanicalAtelierView = lazy(
  () => import("./themes/botanical-atelier/BotanicalAtelierView"),
);

interface LettersScreenProps {
  onBack: () => void;
}

const META_SELECTORS = [
  'meta[name="title"]',
  'meta[name="description"]',
  'meta[property="og:title"]',
  'meta[property="og:description"]',
  'meta[name="twitter:title"]',
  'meta[name="twitter:description"]',
  'meta[name="robots"]',
] as const;

const LettersScreen = ({ onBack }: LettersScreenProps) => {
  const [token, setToken] = useState<string | null>(null);
  const [letter, setLetter] = useState<LetterContentResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    trackPortfolioEvent(PortfolioTelemetryType.LETTERS_PAGE_VIEW, {
      path: window.location.pathname,
      referrer: document.referrer,
    });
  }, []);

  // Save portfolio metadata on mount & restore on unmount; show neutral "Surat" while locked
  // and switch to "Untuk {Nama}" only after verified decryption
  useEffect(() => {
    const prevTitle = document.title;
    const prevMeta = new Map<string, string>();
    META_SELECTORS.forEach((selector) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) prevMeta.set(selector, el.content);
    });

    const setMeta = (selector: string, value: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = value;
    };

    const pageTitle = letter
      ? letter.recipientName?.trim()
        ? `Untuk ${letter.recipientName.trim()}`
        : letter.title?.trim() || "Surat"
      : "Surat";

    document.title = pageTitle;
    setMeta('meta[name="title"]', pageTitle);
    setMeta('meta[name="description"]', "");
    setMeta('meta[property="og:title"]', pageTitle);
    setMeta('meta[property="og:description"]', "");
    setMeta('meta[name="twitter:title"]', pageTitle);
    setMeta('meta[name="twitter:description"]', "");
    setMeta('meta[name="robots"]', "noindex, nofollow");

    return () => {
      document.title = prevTitle;
      prevMeta.forEach((content, selector) => {
        setMeta(selector, content);
      });
    };
  }, [letter]);

  const handleVerified = async (accessToken: string) => {
    setLoading(true);
    setLoadError("");
    try {
      const content = await fetchPrivateLetterContent(accessToken);
      setToken(accessToken);
      setLetter(content);
    } catch (err) {
      setToken(null);
      setLetter(null);
      setLoadError(err instanceof Error ? err.message : "Gagal memuat konten.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 text-primary dark:text-[#EDEAE2]">
        <div className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-2 max-w-sm w-full">
          <div className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-tertiary text-[#18181B] border-2 border-primary inline-block">
            MEMUAT
          </div>
          <p className="font-bold text-base">Memuat...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 text-primary dark:text-[#EDEAE2]">
        <div className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-4 max-w-sm w-full">
          <div className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-red-200 text-[#18181B] border-2 border-primary inline-block">
            AKSES GAGAL
          </div>
          <p className="font-bold text-sm">{loadError}</p>
          <div className="flex justify-center gap-3">
            <AppButton
              label="COBA LAGI"
              type="secondary"
              onClick={() => setLoadError("")}
            />
            <AppButton label="KEMBALI" type="primary" onClick={onBack} />
          </div>
        </div>
      </div>
    );
  }

  if (letter && token) {
    const activeTheme = letter.theme || LetterTheme.ROSE_MOON;
    return (
      <Suspense fallback={null}>
        {activeTheme === LetterTheme.MIDNIGHT_VINYL ? (
          <MidnightVinylView letter={letter} token={token} onExit={onBack} />
        ) : activeTheme === LetterTheme.BOTANICAL_ATELIER ? (
          <BotanicalAtelierView letter={letter} token={token} onExit={onBack} />
        ) : (
          <RoseMoonView letter={letter} token={token} onExit={onBack} />
        )}
      </Suspense>
    );
  }

  return <LetterGate onVerified={handleVerified} onBack={onBack} />;
};

export default LettersScreen;
