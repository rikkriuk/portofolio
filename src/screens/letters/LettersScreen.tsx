import { Suspense, lazy, useEffect, useState, useSyncExternalStore } from "react";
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

const Character = lazy(() => import("../../components/Character"));
const RoseMoonView = lazy(() => import("./themes/rose-moon/RoseMoonView"));
const MidnightVinylView = lazy(
  () => import("./themes/midnight-vinyl/MidnightVinylView"),
);
const BotanicalAtelierView = lazy(
  () => import("./themes/botanical-atelier/BotanicalAtelierView"),
);

const emptySubscribe = () => () => {};

interface LettersScreenProps {
  onBack: () => void;
}

const LettersScreen = ({ onBack }: LettersScreenProps) => {
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const [is3DEnabled, setIs3DEnabled] = useState(true);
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

  // Show neutral "Surat" while locked and switch to "Untuk {Nama}" only after verified decryption
  useEffect(() => {
    const isOnLettersPath = () => {
      const normalized = window.location.pathname
        .replace(/\/+$/, "")
        .toLowerCase();
      return normalized === "/latters" || normalized === "/letters";
    };

    const setMeta = (selector: string, value: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = value;
    };

    const pageTitle = letter
      ? letter.recipientName?.trim()
        ? `Untuk ${letter.recipientName.trim()}`
        : letter.title?.trim() || "Surat"
      : "Surat";

    if (isOnLettersPath()) {
      document.title = pageTitle;
      setMeta('meta[name="title"]', pageTitle);
      setMeta('meta[name="description"]', "");
      setMeta('meta[name="robots"]', "noindex, nofollow");
    }

    return () => {
      if (isOnLettersPath()) {
        document.title = "Surat";
        setMeta('meta[name="title"]', "Surat");
      }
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

  const isUnlocked = Boolean(letter && token);

  if (isUnlocked && letter && token) {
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

  return (
    <>
      {isHydrated && (
        <Suspense fallback={null}>
          <Character
            enabled={is3DEnabled}
            bannerText="Hallo"
            bannerTone="greet"
            staticSit
          />
        </Suspense>
      )}

      {loading ? (
        <main className="min-h-screen flex items-center justify-center px-4 text-primary dark:text-[#EDEAE2]">
          <div
            data-platform="letter-gate-card"
            className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-2 max-w-sm w-full"
          >
            <div className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-tertiary text-[#18181B] border-2 border-primary inline-block">
              MEMUAT
            </div>
            <p className="font-bold text-base">Memuat...</p>
          </div>
        </main>
      ) : loadError ? (
        <main className="min-h-screen flex items-center justify-center px-4 text-primary dark:text-[#EDEAE2]">
          <div
            data-platform="letter-gate-card"
            className="border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[8px_8px_0_0_#18181B] px-8 py-6 text-center space-y-4 max-w-sm w-full"
          >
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
        </main>
      ) : (
        <LetterGate
          onVerified={handleVerified}
          onBack={onBack}
          is3DEnabled={is3DEnabled}
          onToggle3D={() => setIs3DEnabled((prev) => !prev)}
        />
      )}
    </>
  );
};

export default LettersScreen;
