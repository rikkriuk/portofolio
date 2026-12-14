import { useEffect, useRef } from "react";
import { useLang } from "../lang";

/**
 * Observes elements marked with `[data-reveal]` inside the returned ref scope
 * and triggers a one-time snappy entrance animation when they enter the viewport.
 */
export function useRevealScope<T extends HTMLElement = HTMLElement>(
  reobserveKey?: string | number
) {
  const scopeRef = useRef<T>(null);
  const { locale } = useLang();

  useEffect(() => {
    const scope = scopeRef.current;
    if (!scope) return;

    const getTargets = () => {
      const descendants = Array.from(
        scope.querySelectorAll<HTMLElement>("[data-reveal]")
      );
      return scope.hasAttribute("data-reveal")
        ? [scope, ...descendants]
        : descendants;
    };

    const revealElement = (el: HTMLElement) => {
      if (el.dataset.revealed !== "true") {
        el.dataset.revealed = "true";
      }
    };

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || typeof IntersectionObserver === "undefined") {
      getTargets().forEach(revealElement);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight + 60) {
            const el = entry.target as HTMLElement;
            revealElement(el);
            observer.unobserve(el);
          }
        }
      },
      {
        threshold: 0.01,
        rootMargin: "80px 0px 60px 0px",
      }
    );

    const scanTargets = () => {
      const vh = window.innerHeight;
      for (const el of getTargets()) {
        if (el.dataset.revealed === "true") continue;
        const rect = el.getBoundingClientRect();
        if (rect.top < vh + 60) {
          revealElement(el);
          observer.unobserve(el);
        } else {
          observer.observe(el);
        }
      }
    };

    scanTargets();

    const mutationObserver = new MutationObserver(() => {
      scanTargets();
    });
    mutationObserver.observe(scope, { childList: true, subtree: true });

    window.addEventListener("scroll", scanTargets, { passive: true });
    window.addEventListener("resize", scanTargets, { passive: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("scroll", scanTargets);
      window.removeEventListener("resize", scanTargets);
    };
  }, [reobserveKey, locale]);

  return scopeRef;
}
