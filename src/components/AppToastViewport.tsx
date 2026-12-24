import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { dismissToast, useToasts, type ToastVariant } from "../helpers/toast";

const VARIANT_STYLE: Record<
  ToastVariant,
  { bg: string; icon: typeof Info }
> = {
  success: { bg: "bg-[#B2F2BB]", icon: CheckCircle2 },
  error: { bg: "bg-[#FFA8A8]", icon: AlertTriangle },
  info: { bg: "bg-tertiary", icon: Info },
};

const AppToastViewport = () => {
  const toasts = useToasts();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-20 right-3 sm:right-5 z-[95] flex flex-col gap-3 w-[min(92vw,380px)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const variant = VARIANT_STYLE[toast.type];
        const IconComp = variant.icon;

        return (
          <div
            key={toast.id}
            role={toast.type === "error" ? "alert" : "status"}
            className="pointer-events-auto border-[3px] border-primary bg-[#FAF7F2] dark:bg-[#252832] text-primary dark:text-[#EDEAE2] shadow-[6px_6px_0_0_#18181B] p-3.5 flex items-start gap-3 transition-all"
          >
            <div
              className={`${variant.bg} border-2 border-primary p-1.5 shrink-0 text-[#18181B]`}
            >
              <IconComp size={18} strokeWidth={2.75} />
            </div>

            <div className="min-w-0 flex-1">
              <div className="font-mono-brutal text-xs font-extrabold uppercase tracking-wide">
                {toast.title}
              </div>
              {toast.message && (
                <p className="text-xs font-semibold text-primary/85 dark:text-[#EDEAE2]/85 mt-0.5 leading-snug break-words">
                  {toast.message}
                </p>
              )}
            </div>

            <button
              type="button"
              data-sound="close"
              aria-label="Close notification"
              onClick={() => dismissToast(toast.id)}
              className="shrink-0 p-1 border-2 border-primary bg-white dark:bg-[#2E3342] text-primary dark:text-[#EDEAE2] hover:bg-tertiary hover:text-[#18181B] transition-colors cursor-pointer"
            >
              <X size={14} strokeWidth={3} />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export default AppToastViewport;
