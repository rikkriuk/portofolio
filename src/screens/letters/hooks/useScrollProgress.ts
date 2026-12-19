import { useEffect, useRef } from "react";

export function useScrollProgress(dimension: "height" | "width" = "height") {
  const fillRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const updateProgress = () => {
      const root = document.documentElement;
      const ratio = root.scrollTop / (root.scrollHeight - root.clientHeight || 1);
      const pct = `${Math.min(100, Math.max(0, ratio * 100))}%`;
      if (fillRef.current) {
        fillRef.current.style[dimension] = pct;
      }
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    updateProgress();
    return () => window.removeEventListener("scroll", updateProgress);
  }, [dimension]);

  return fillRef;
}
