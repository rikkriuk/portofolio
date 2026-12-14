import { useEffect, useState, type CSSProperties } from "react";
import { Award, ExternalLink, ShieldCheck, X } from "lucide-react";
import AppButton from "../../../components/AppButton";
import Badge from "../../../components/Badge";
import { useLang } from "../../../lang";
import { useRevealScope } from "../../../hooks/useRevealScope";
import { usePortfolioContent } from "../../../content/PortfolioContentContext";

type CertificateItem = {
  name: string;
  issuer: string;
  category: string;
  credentialId: string;
  url: string;
  previewEmbedUrl?: string;
  bg: string;
};

const CERT_CARD_SURFACE_MAP: Record<string, string> = {
  "bg-white": "bg-white dark:bg-[#2A2E39]",
  "bg-[#FFF59D]": "bg-[#FFF59D] dark:bg-[#352E20]",
  "bg-[#FFE066]": "bg-[#FFE066] dark:bg-[#352E20]",
  "bg-[#B2F2BB]": "bg-[#B2F2BB] dark:bg-[#213329]",
  "bg-[#A5D8FF]": "bg-[#A5D8FF] dark:bg-[#1F2E3C]",
  "bg-[#E9D8FD]": "bg-[#E9D8FD] dark:bg-[#2C263B]",
  "bg-[#FFD6A5]": "bg-[#FFD6A5] dark:bg-[#352A22]",
};

const InsightSection = () => {
  const { lang } = useLang();
  const { cms } = usePortfolioContent();
  const scopeRef = useRevealScope<HTMLElement>();
  const [selectedCert, setSelectedCert] = useState<CertificateItem | null>(null);

  const certificates: CertificateItem[] = (cms?.certificates ?? []).map((c) => ({
    name: c.name,
    issuer: c.issuer,
    category: c.category,
    credentialId: c.credentialId,
    url: c.url,
    previewEmbedUrl: c.previewEmbedUrl ?? undefined,
    bg: c.bg,
  }));

  useEffect(() => {
    if (!selectedCert) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedCert(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedCert]);

  return (
    <section ref={scopeRef} id="insights" className="space-y-10 scroll-mt-24">
      <div
        data-reveal=""
        className="flex flex-col md:flex-row justify-between md:items-end gap-4 border-b-4 border-primary dark:border-[#3F4556] pb-4"
      >
        <div>
          <span className="font-mono-brutal text-xs font-extrabold px-2 py-0.5 bg-[#A5D8FF] dark:bg-[#21303E] text-[#18181B] dark:text-[#93C5FD] border-2 border-primary">
            {lang("certificates.eyebrow")} ({certificates.length})
          </span>
          <h2 className="font-extrabold text-4xl md:text-5xl text-primary dark:text-[#EDEAE2] mt-2">
            {lang("certificates.title")}
          </h2>
        </div>
        <p className="font-mono-brutal text-xs md:text-sm font-bold text-primary/80 dark:text-[#EDEAE2]/80">
          {lang("certificates.subtitle")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {certificates.map((cert, index) => {
          const surfaceClass = CERT_CARD_SURFACE_MAP[cert.bg] ?? "bg-white dark:bg-[#2A2E39]";
          return (
            <button
              key={cert.name}
              type="button"
              data-platform="cert-card"
              data-reveal=""
              style={{ "--reveal-delay": `${(index % 3) * 55}ms` } as CSSProperties}
              onClick={() => setSelectedCert(cert)}
              className={`${surfaceClass} text-[#18181B] dark:text-[#EDEAE2] text-left border-[3px] border-primary p-5 shadow-[5px_5px_0_0_#18181B] flex flex-col justify-between gap-4 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_0_#18181B] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all cursor-pointer group`}
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <div className="p-2 bg-white dark:bg-[#1F222A] text-[#18181B] dark:text-[#EDEAE2] border-[3px] border-primary shadow-[3px_3px_0_0_#18181B] shrink-0">
                  <Award className="w-5 h-5" strokeWidth={2.5} />
                </div>
                <Badge
                  label={`#${String(index + 1).padStart(2, "0")} • ${cert.category}`}
                  color="bg-primary text-white"
                  size={10}
                />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-extrabold text-base md:text-lg leading-snug">
                  {cert.name}
                </h3>
                <p className="font-mono-brutal text-xs font-bold text-[#18181B]/75 dark:text-[#EDEAE2]/75">
                  {cert.issuer}
                </p>
              </div>

              <div className="w-full pt-2 border-t-2 border-dashed border-[#18181B]/25 dark:border-[#EDEAE2]/25 flex items-center justify-between font-mono-brutal text-[11px] font-extrabold">
                <span className="group-hover:text-secondary-dark dark:group-hover:text-[#A5B4FC] underline underline-offset-4">
                  {cert.previewEmbedUrl
                    ? lang("certificates.previewAction")
                    : lang("certificates.viewAction")}
                </span>
                <ExternalLink size={14} strokeWidth={2.5} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Certificate Preview & Verification Modal */}
      {selectedCert && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-primary/80 flex items-center justify-center p-4"
          onClick={() => setSelectedCert(null)}
        >
          <div
            className="bg-[#FAF7F2] dark:bg-[#252832] text-primary dark:text-[#EDEAE2] border-4 border-primary shadow-[12px_12px_0_0_#FFE066] max-w-3xl w-full p-6 md:p-8 space-y-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b-4 border-primary dark:border-[#3F4556] pb-4">
              <div className="space-y-2">
                <Badge
                  label={`${selectedCert.category} // ${selectedCert.issuer}`}
                  color="bg-secondary text-white"
                  size={11}
                />
                <h3 className="font-extrabold text-xl md:text-2xl leading-tight">
                  {selectedCert.name}
                </h3>
                <p className="font-mono-brutal text-xs font-bold text-primary/70 dark:text-[#EDEAE2]/70">
                  {lang("certificates.credentialIdPrefix")} {selectedCert.credentialId}
                </p>
              </div>

              <AppButton
                label={<X size={20} strokeWidth={3} />}
                type="tertiary"
                onClick={() => setSelectedCert(null)}
                className="p-2!"
              />
            </div>

            {selectedCert.previewEmbedUrl ? (
              /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(selectedCert.previewEmbedUrl) ? (
                <div className="border-4 border-primary bg-white overflow-hidden shadow-[6px_6px_0_0_#18181B]">
                  <img
                    src={selectedCert.previewEmbedUrl}
                    alt={selectedCert.name}
                    className="w-full max-h-[460px] object-contain bg-white"
                  />
                </div>
              ) : (
                <div
                  style={{ colorScheme: "light" }}
                  className="border-4 border-primary bg-white overflow-hidden shadow-[6px_6px_0_0_#18181B]"
                >
                  <iframe
                    src={selectedCert.previewEmbedUrl}
                    title={selectedCert.name}
                    style={{ colorScheme: "light" }}
                    className="w-full h-[360px] md:h-[440px] bg-white"
                    allow="autoplay"
                  />
                </div>
              )
            ) : (
              <div className="border-4 border-primary bg-white dark:bg-[#2A2E39] p-6 md:p-8 shadow-[6px_6px_0_0_#18181B] space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3">
                  <span className="inline-flex items-center gap-2 font-mono-brutal text-xs font-extrabold px-3 py-1 bg-[#B2F2BB] dark:bg-[#21352A] text-[#18181B] dark:text-[#86EFAC] border-2 border-primary">
                    <ShieldCheck size={16} strokeWidth={2.75} />
                    {lang("certificates.verifiedBadge")}
                  </span>
                  <span className="font-mono-brutal text-xs font-bold text-primary/70 dark:text-[#EDEAE2]/70">
                    ID: {selectedCert.credentialId}
                  </span>
                </div>

                <div className="py-4 border-y-2 border-dashed border-primary/30 dark:border-[#EDEAE2]/25 space-y-2">
                  <div className="font-mono-brutal text-xs font-bold text-secondary-dark dark:text-[#A5B4FC]">
                    {lang("certificates.awardedTo")}
                  </div>
                  <div className="font-extrabold text-2xl leading-tight">
                    {selectedCert.name}
                  </div>
                  <div className="text-sm font-bold text-primary/80 dark:text-[#EDEAE2]/80">
                    {lang("certificates.issuedByPrefix")} {selectedCert.issuer}
                  </div>
                </div>

                <p className="text-xs font-mono-brutal text-primary/70 dark:text-[#EDEAE2]/70">
                  {lang("certificates.dicodingNotice")}
                </p>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-1">
              <AppButton
                label={lang("certificates.close")}
                type="primary"
                onClick={() => setSelectedCert(null)}
              />
              <AppButton
                label={
                  <span className="flex items-center gap-2">
                    {lang("certificates.openPage")}
                    <ExternalLink size={16} strokeWidth={2.75} />
                  </span>
                }
                type="secondary"
                link={selectedCert.url}
                target="_blank"
                rel="noreferrer"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default InsightSection;
