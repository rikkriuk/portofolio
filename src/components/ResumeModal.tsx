import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Download, ExternalLink, Loader2, Minus, Plus, RotateCcw, X } from "lucide-react";
import AppButton from "./AppButton";
import Badge from "./Badge";
import ModalShell from "./ModalShell";
import { resolveApiBase } from "../content/apiBase";
import { resolveResumeLinks } from "../helpers/resumeUrl";
import {
  PortfolioTelemetryType,
  trackPortfolioEvent,
} from "../helpers/telemetry";
import {
  AnalyticsEventType,
  trackAnalyticsEvent,
} from "../helpers/analytics";
import { showToast } from "../helpers/toast";
import { useLang } from "../lang";
import { usePortfolioContent } from "../content/PortfolioContentContext";

const VIRTUAL_DOC_WIDTH = 860;
const VIRTUAL_DOC_HEIGHT = 2400;
const MIN_SCALE = 0.32;
const MAX_SCALE = 1.25;
const ZOOM_STEP = 0.14;

type ResumeModalProps = {
  onClose: () => void;
};

/**
 * Brutalist Resume PDF preview modal with responsive desktop-sheet scaling and
 * native touch-scrollable framing so narrow mobile viewports never reflow or lock scroll.
 */
const ResumeModal = ({ onClose }: ResumeModalProps) => {
  const { locale, lang } = useLang();
  const { cms } = usePortfolioContent();
  const viewportRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [manualScale, setManualScale] = useState<number | null>(null);
  const [isFrameLoaded, setIsFrameLoaded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const apiBase = resolveApiBase();
  const resumeLinks = resolveResumeLinks(lang("resume.pdfUrl"));
  const fullName = cms?.profile?.general?.fullName || "Riki Ridwan";
  const safePdfFileName = `CV-${(fullName || "Resume")
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, "")
    .replace(/\s+/g, "-") || "Resume"}.pdf`;
  const directDownloadUrl = apiBase
    ? `${apiBase}/v1/public/portfolio/resume/download?locale=${encodeURIComponent(locale)}`
    : resumeLinks?.downloadUrl || "";
  const headerBadge = locale === "id" ? "RESUME // PRATINJAU CV" : "RESUME // CV PREVIEW";
  const fitLabel = locale === "id" ? "PAS" : "FIT";

  useEffect(() => {
    trackPortfolioEvent(PortfolioTelemetryType.RESUME_VIEW, {
      path: "/#resume",
      lang: locale,
    });
    trackAnalyticsEvent(AnalyticsEventType.RESUME_VIEW, "Resume Modal", {
      path: "/#resume",
      lang: locale,
    });
  }, [locale]);

  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const measure = () => {
      setContainerWidth(el.clientWidth);
    };
    measure();

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const innerPadding = containerWidth > 0 && containerWidth < 640 ? 12 : 16;
  const availableWidth = Math.max(0, containerWidth - innerPadding);
  const fitScale = availableWidth > 0
    ? Math.max(MIN_SCALE, Math.min(1, availableWidth / VIRTUAL_DOC_WIDTH))
    : 1;

  const useDesktopSheetScaling = Boolean(
    resumeLinks?.kind === "gdoc" &&
    containerWidth > 0 &&
    (availableWidth < VIRTUAL_DOC_WIDTH || manualScale !== null)
  );
  const activeScale = manualScale ?? fitScale;
  const displayPercent = Math.round((useDesktopSheetScaling ? activeScale : 1) * 100);

  const handleZoomOut = () => {
    const current = useDesktopSheetScaling ? activeScale : 1;
    setManualScale(Math.max(MIN_SCALE, Number((current - ZOOM_STEP).toFixed(2))));
  };

  const handleZoomIn = () => {
    const current = useDesktopSheetScaling ? activeScale : 1;
    setManualScale(Math.min(MAX_SCALE, Number((current + ZOOM_STEP).toFixed(2))));
  };

  const handleResetZoom = () => {
    setManualScale(null);
  };

  const handleDownloadPdf = async () => {
    if (isDownloading || !directDownloadUrl) return;

    trackPortfolioEvent(PortfolioTelemetryType.RESUME_DOWNLOAD, {
      path: "/#resume",
      lang: locale,
    });
    trackAnalyticsEvent(AnalyticsEventType.RESUME_DOWNLOAD, "Resume PDF", {
      path: "/#resume",
      lang: locale,
    });

    if (!apiBase) {
      setIsDownloading(true);
      window.open(directDownloadUrl, "_blank", "noopener,noreferrer");
      window.setTimeout(() => {
        setIsDownloading(false);
        showToast({
          type: "success",
          title: lang("resume.downloadSuccessTitle"),
          message: lang("resume.downloadSuccessMsg"),
        });
      }, 600);
      return;
    }

    setIsDownloading(true);
    try {
      const res = await fetch(directDownloadUrl);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const rawBlob = await res.blob();
      const pdfBlob =
        rawBlob.type === "application/pdf"
          ? rawBlob
          : new Blob([rawBlob], { type: "application/pdf" });

      const disposition = res.headers.get("content-disposition") || "";
      const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
      const basicMatch = disposition.match(/filename="?([^";]+)"?/i);
      const headerFilename = utf8Match?.[1]
        ? decodeURIComponent(utf8Match[1].trim())
        : basicMatch?.[1]?.trim();
      const filename = headerFilename || safePdfFileName;

      const blobUrl = window.URL.createObjectURL(pdfBlob);
      const anchor = document.createElement("a");
      anchor.href = blobUrl;
      anchor.download = filename;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 10_000);

      showToast({
        type: "success",
        title: lang("resume.downloadSuccessTitle"),
        message: lang("resume.downloadSuccessMsg"),
      });
    } catch {
      showToast({
        type: "error",
        title: lang("resume.downloadErrorTitle"),
        message: lang("resume.downloadErrorMsg"),
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <ModalShell
      onClose={onClose}
      maxWidthClass="max-w-5xl"
      overlayPaddingClass="p-2 sm:p-4"
      shadowClass="shadow-[6px_6px_0_0_#B2F2BB] sm:shadow-[10px_10px_0_0_#B2F2BB]"
      panelClassName="h-[90dvh] flex flex-col p-3 sm:p-5 gap-2.5 sm:gap-3 overflow-hidden"
    >
      <div className="shrink-0 flex items-center justify-between gap-3 border-b-[3px] border-primary dark:border-[#3F4556] pb-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Badge label={headerBadge} color="bg-tertiary dark:bg-[#DFBE4C] text-[#18181B]" size={10} />
          <h2 className="font-extrabold text-base sm:text-xl truncate">
            {fullName}
          </h2>
        </div>
        <AppButton
          label={<X size={18} strokeWidth={3} />}
          type="tertiary"
          sound="close"
          onClick={onClose}
          className="p-1.5! sm:p-2! shrink-0"
        />
      </div>

      <div
        className="flex-1 min-h-0 relative border-[3px] border-primary bg-[#EAE6DE] dark:bg-[#1B1E26] overflow-hidden"
        style={{ contain: "layout paint" }}
      >
        <div
          ref={viewportRef}
          className={`w-full h-full ${
            useDesktopSheetScaling ? "overflow-auto overscroll-contain p-1.5 sm:p-2" : "overflow-hidden"
          }`}
          style={{ WebkitOverflowScrolling: "touch", contain: "paint" }}
        >
          {!resumeLinks ? (
            <div className="h-full flex items-center justify-center p-6 text-center font-mono-brutal text-xs opacity-75">
              {locale === "id" ? "Link resume belum tersedia." : "Resume link is not configured."}
            </div>
          ) : containerWidth === 0 ? null : useDesktopSheetScaling ? (
            <div
              style={{
                width: Math.round(VIRTUAL_DOC_WIDTH * activeScale),
                height: Math.round(VIRTUAL_DOC_HEIGHT * activeScale),
              }}
              className="relative mx-auto bg-white shadow-[3px_3px_0_0_rgba(24,24,27,0.18)] overflow-hidden"
            >
              <iframe
                src={resumeLinks.previewUrl}
                title={`${fullName} Resume`}
                onLoad={() => setIsFrameLoaded(true)}
                style={{
                  width: VIRTUAL_DOC_WIDTH,
                  height: VIRTUAL_DOC_HEIGHT,
                  transform: `scale(${activeScale})`,
                  transformOrigin: "top left",
                  pointerEvents: "none",
                  colorScheme: "light",
                }}
                className="border-0 bg-white block"
                allow="autoplay"
              />
            </div>
          ) : (
            <iframe
              src={resumeLinks.previewUrl}
              title={`${fullName} Resume`}
              onLoad={() => setIsFrameLoaded(true)}
              style={{ colorScheme: "light" }}
              className="w-full h-full border-0 bg-white block"
              allow="autoplay"
            />
          )}
        </div>

        {resumeLinks && !isFrameLoaded && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#FAF7F2]/85 dark:bg-[#1F222A]/85">
            <span className="font-mono-brutal text-xs font-bold px-3 py-1.5 border-2 border-primary bg-tertiary text-[#18181B]">
              {lang("resume.previewHint")}
            </span>
          </div>
        )}
      </div>

      {resumeLinks && (
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-0.5">
          {resumeLinks.kind === "gdoc" && containerWidth > 0 ? (
            <div className="flex items-center gap-1 font-mono-brutal text-[11px] sm:text-xs font-extrabold">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={activeScale <= MIN_SCALE}
                aria-label="Zoom out CV"
                className="p-1 sm:p-1.5 border-2 border-primary bg-white dark:bg-[#2E3342] text-primary dark:text-[#EDEAE2] shadow-[2px_2px_0_0_#18181B] disabled:opacity-40 cursor-pointer"
              >
                <Minus size={12} strokeWidth={2.75} />
              </button>
              <span className="min-w-[38px] sm:min-w-[46px] text-center px-1 sm:px-1.5 py-0.5 sm:py-1 border-2 border-primary bg-[#FAF7F2] dark:bg-[#252832]">
                {displayPercent}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={activeScale >= MAX_SCALE}
                aria-label="Zoom in CV"
                className="p-1 sm:p-1.5 border-2 border-primary bg-white dark:bg-[#2E3342] text-primary dark:text-[#EDEAE2] shadow-[2px_2px_0_0_#18181B] disabled:opacity-40 cursor-pointer"
              >
                <Plus size={12} strokeWidth={2.75} />
              </button>
              {manualScale !== null && (
                <button
                  type="button"
                  onClick={handleResetZoom}
                  aria-label="Fit CV width"
                  className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 sm:py-1 border-2 border-primary bg-tertiary text-[#18181B] shadow-[2px_2px_0_0_#18181B] cursor-pointer"
                >
                  <RotateCcw size={10} strokeWidth={2.75} />
                  {fitLabel}
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
            <AppButton
              label={
                <span className="flex items-center gap-1 text-[11px] sm:text-sm whitespace-nowrap">
                  <ExternalLink size={13} strokeWidth={2.5} />
                  {lang("resume.openDoc")}
                </span>
              }
              type="primary"
              link={resumeLinks.openUrl}
              target="_blank"
              rel="noreferrer"
              className="py-1.5! px-2! sm:py-2! sm:px-3.5!"
            />
            <AppButton
              label={
                <span className="flex items-center gap-1.5 text-[11px] sm:text-sm whitespace-nowrap">
                  {isDownloading ? (
                    <Loader2 size={13} strokeWidth={2.75} className="animate-spin" />
                  ) : (
                    <Download size={13} strokeWidth={2.75} />
                  )}
                  {isDownloading
                    ? lang("resume.downloadingPdf")
                    : lang("resume.downloadPdf")}
                </span>
              }
              type="tertiary"
              disabled={isDownloading}
              onClick={() => void handleDownloadPdf()}
              className="py-1.5! px-2.5! sm:py-2! sm:px-4!"
            />
          </div>
        </div>
      )}
    </ModalShell>
  );
};

export default ResumeModal;
