import type { ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalShellProps = {
  onClose: () => void;
  maxWidthClass?: string;
  shadowClass?: string;
  overlayPaddingClass?: string;
  panelClassName?: string;
  children: ReactNode;
};

const ModalShell = ({
  onClose,
  maxWidthClass = "max-w-2xl",
  shadowClass = "shadow-[12px_12px_0_0_#FFE066]",
  overlayPaddingClass = "p-4",
  panelClassName = "p-6 md:p-8 space-y-5 overflow-y-auto overscroll-contain",
  children,
}: ModalShellProps) => {
  const modalTree = (
    <div role="dialog" aria-modal="true">
      {/* Backdrop sits above page UI (z-48) and below behind-modal character climb (z-50) */}
      <div
        data-sound="close"
        className="fixed inset-0 z-[49] bg-primary/80"
        onClick={onClose}
      />
      <div className={`fixed inset-0 z-[52] flex items-center justify-center ${overlayPaddingClass} pointer-events-none`}>
        <div
          data-modal-card="true"
          className={`modal-scroll-panel pointer-events-auto relative bg-[#FAF7F2] dark:bg-[#252832] text-primary dark:text-[#EDEAE2] border-4 border-primary ${shadowClass} ${maxWidthClass} w-full ${panelClassName}`}
          onClick={(e) => e.stopPropagation()}
        >
          {children}
        </div>
      </div>
    </div>
  );

  if (typeof document === "undefined") return modalTree;
  return createPortal(modalTree, document.body);
};

export default ModalShell;
