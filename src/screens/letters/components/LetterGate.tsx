import { useRef, useState } from "react";
import { ArrowLeft, KeyRound, Lock, MailOpen, Moon, Sun } from "lucide-react";
import AppButton from "../../../components/AppButton";
import { useTheme } from "../../../theme";
import { verifyLetterAccess } from "../api/letterApi";

interface LetterGateProps {
  onVerified: (token: string) => void;
  onBack: () => void;
  is3DEnabled?: boolean;
  onToggle3D?: () => void;
}

const LetterGate = ({
  onVerified,
  onBack,
  is3DEnabled = true,
  onToggle3D,
}: LetterGateProps) => {
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [nameConfirmed, setNameConfirmed] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Isi nama terlebih dahulu.");
      return;
    }
    if (nameConfirmed && !code.trim()) {
      setErrorMsg("Masukkan PIN akses terlebih dahulu.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    setStatusMsg("Memeriksa...");

    try {
      const res = await verifyLetterAccess(name, nameConfirmed ? code : "");
      if (res.requiresCode) {
        setNameConfirmed(true);
        setStatusMsg("Identitas terkonfirmasi.");
        setLoading(false);
        requestAnimationFrame(() => codeInputRef.current?.focus());
        return;
      }

      if (!res.ok || !res.token) {
        setStatusMsg("");
        setErrorMsg(
          res.message ||
            (nameConfirmed ? "PIN akses tidak valid." : "Nama tidak cocok."),
        );
        setLoading(false);
        return;
      }

      setStatusMsg("");
      setToken(res.token);
      setLoading(false);
    } catch {
      setStatusMsg("");
      setErrorMsg("Gagal terhubung ke server.");
      setLoading(false);
    }
  };

  const resetGate = () => {
    setNameConfirmed(false);
    setCode("");
    setErrorMsg("");
    setStatusMsg("");
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 py-6 text-primary dark:text-[#EDEAE2]">
      {/* Top Neo-Brutalist Navigation Bar */}
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-3">
        <AppButton
          label={
            <span className="inline-flex items-center gap-2 font-mono-brutal text-xs">
              <ArrowLeft className="w-4 h-4" /> KEMBALI
            </span>
          }
          type="primary"
          className="!py-2 !px-3"
          onClick={onBack}
        />

        <div className="flex items-center gap-2.5">
          {onToggle3D && (
            <button
              type="button"
              onClick={onToggle3D}
              data-sound="toggle"
              aria-label={is3DEnabled ? "Nonaktifkan karakter 3D" : "Aktifkan karakter 3D"}
              className={`inline-flex items-center justify-center px-3 h-10 border-[3px] border-primary font-mono-brutal text-xs font-extrabold shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer ${
                is3DEnabled
                  ? "bg-[#B2F2BB] text-[#18181B]"
                  : "bg-[#F3EFE6] dark:bg-[#2E3340] text-primary dark:text-[#EDEAE2]"
              }`}
            >
              {is3DEnabled ? "3D" : "3D OFF"}
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            data-sound="toggle"
            aria-label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            className="inline-flex items-center justify-center w-10 h-10 border-[3px] border-primary bg-[#F3EFE6] dark:bg-[#2E3340] shadow-[4px_4px_0_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4 text-[#FFE066]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Center Brutalist Card */}
      <main className="my-auto py-8 flex justify-center">
        <div
          data-platform="letter-gate-card"
          className="w-full max-w-md border-4 border-primary bg-white dark:bg-[#2A2E39] shadow-[10px_10px_0_0_#18181B] p-6 md:p-8 space-y-6"
        >
          <div className="flex items-center justify-end gap-2">
            <span
              data-platform="inner-pill"
              data-inner="true"
              className="inline-flex items-center gap-1 font-mono-brutal text-[11px] font-bold px-2.5 py-0.5 bg-tertiary text-[#18181B] border-2 border-primary"
            >
              <Lock className="w-3 h-3" /> 2-STEP
            </span>
          </div>

          {token ? (
            <div className="space-y-5 text-center py-2">
              <div className="mx-auto w-14 h-14 border-[3px] border-primary bg-[#B2F2BB] text-[#18181B] shadow-[4px_4px_0_0_#18181B] flex items-center justify-center">
                <MailOpen className="w-7 h-7" strokeWidth={2.4} />
              </div>
              <div className="space-y-1">
                <h1
                  data-platform="inner-text"
                  data-inner="true"
                  data-text-contour="true"
                  className="text-2xl font-extrabold tracking-tight inline-block"
                >
                  Akses Terverifikasi
                </h1>
                <p className="font-mono-brutal text-xs opacity-75">
                  Klik tombol di bawah untuk melanjutkan.
                </p>
              </div>
              <div data-platform="inner-btn" data-inner="true">
                <AppButton
                  label={
                    <span className="inline-flex items-center gap-2 font-mono-brutal">
                      <MailOpen className="w-4 h-4" /> BUKA SEKARANG
                    </span>
                  }
                  type="secondary"
                  sound="card"
                  className="w-full"
                  onClick={() => onVerified(token)}
                />
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-1">
                <h1
                  data-platform="inner-text"
                  data-inner="true"
                  data-text-contour="true"
                  className="text-2xl font-extrabold tracking-tight inline-block"
                >
                  {nameConfirmed ? "PIN Diperlukan" : "Konfirmasi Identitas"}
                </h1>
                <p className="font-mono-brutal text-xs opacity-75">
                  {nameConfirmed
                    ? "Masukkan PIN akses untuk melanjutkan."
                    : "Masukkan nama lengkap untuk melanjutkan."}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="letter-name-input"
                    className="font-mono-brutal text-xs font-extrabold tracking-wider uppercase"
                  >
                    NAMA LENGKAP
                  </label>
                  <input
                    id="letter-name-input"
                    type="text"
                    value={name}
                    disabled={nameConfirmed || loading}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder="Nama lengkap"
                    autoComplete="name"
                    className="p-3 border-[3px] border-primary rounded-none font-bold bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2] w-full focus:outline-none focus:bg-[#FFE066]/30 dark:focus:bg-[#323745] focus:shadow-[4px_4px_0_0_#18181B] placeholder:text-primary/40 dark:placeholder:text-[#EDEAE2]/40 disabled:opacity-65"
                  />
                </div>

                {nameConfirmed && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="letter-pin-input"
                        className="font-mono-brutal text-xs font-extrabold tracking-wider uppercase inline-flex items-center gap-1"
                      >
                        <KeyRound className="w-3.5 h-3.5" /> PIN AKSES
                      </label>
                      <button
                        type="button"
                        onClick={resetGate}
                        className="font-mono-brutal text-[11px] font-bold underline cursor-pointer opacity-75 hover:opacity-100"
                      >
                        Ganti nama
                      </button>
                    </div>
                    <input
                      ref={codeInputRef}
                      id="letter-pin-input"
                      type="password"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={code}
                      disabled={loading}
                      onChange={(e) => {
                        setCode(e.target.value);
                        if (errorMsg) setErrorMsg("");
                      }}
                      placeholder="Masukkan PIN"
                      className="p-3 border-[3px] border-primary rounded-none font-bold bg-[#FAF7F2] dark:bg-[#1F222A] text-primary dark:text-[#EDEAE2] w-full focus:outline-none focus:bg-[#FFE066]/30 dark:focus:bg-[#323745] focus:shadow-[4px_4px_0_0_#18181B] placeholder:text-primary/40 dark:placeholder:text-[#EDEAE2]/40"
                    />
                  </div>
                )}
              </div>

              {(errorMsg || statusMsg) && (
                <div
                  role="status"
                  className={`font-mono-brutal text-xs font-bold px-3 py-2 border-2 border-primary ${
                    errorMsg
                      ? "bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300"
                      : "bg-[#B2F2BB] text-[#18181B]"
                  }`}
                >
                  {errorMsg ? `! ${errorMsg}` : statusMsg}
                </div>
              )}

              <div data-platform="inner-btn" data-inner="true">
                <AppButton
                  label={
                    loading
                      ? "MEMERIKSA..."
                      : nameConfirmed
                        ? "VERIFIKASI PIN →"
                        : "LANJUTKAN →"
                  }
                  type="secondary"
                  buttonType="submit"
                  disabled={loading}
                  className="w-full"
                />
              </div>
            </form>
          )}
        </div>
      </main>

      {/* Footer note */}
      <footer
        data-platform="footer"
        className="max-w-3xl w-full mx-auto text-center py-1"
      >
        <p className="font-mono-brutal text-[11px] font-bold opacity-60">
          RIKKRIUK.DEV
        </p>
      </footer>
    </div>
  );
};

export default LetterGate;
