import { useEffect, useRef, useState } from "react";

interface TypingRevealOptions {
  delayMs?: number;
  variationMs?: number;
  enqueueDelayMs?: number;
}

export function useEditorialTypingReveal(
  momentsCount: number,
  options: TypingRevealOptions = {},
) {
  const { delayMs = 30, variationMs = 14, enqueueDelayMs = 420 } = options;
  const [visibleMoments, setVisibleMoments] = useState<Record<number, boolean>>({});
  const [skipVisible, setSkipVisible] = useState(false);
  const [outroVisible, setOutroVisible] = useState(false);

  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const outroRef = useRef<HTMLDivElement | null>(null);
  const skipTypingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const queue: HTMLElement[] = [];
    let isTyping = false;
    let currentCharacters: HTMLElement[] = [];
    let typingTimer: number | null = null;
    const delayTimers: number[] = [];

    const finishCurrent = () => {
      if (typingTimer !== null) {
        window.clearTimeout(typingTimer);
        typingTimer = null;
      }
      currentCharacters = [];
      isTyping = false;
      setSkipVisible(false);
      processQueue();
    };

    const processQueue = () => {
      if (isTyping || queue.length === 0) return;
      const section = queue.shift();
      if (!section) return;

      isTyping = true;
      currentCharacters = Array.from(section.querySelectorAll<HTMLElement>(".ch"));
      let idx = 0;
      setSkipVisible(true);

      const step = () => {
        if (idx >= currentCharacters.length) {
          finishCurrent();
          return;
        }
        currentCharacters[idx].classList.add("seen");
        idx += 1;
        typingTimer = window.setTimeout(
          step,
          delayMs + Math.random() * variationMs,
        );
      };

      step();
    };

    skipTypingRef.current = () => {
      if (!isTyping) return;
      currentCharacters.forEach((ch) => ch.classList.add("seen"));
      finishCurrent();
    };

    const typedSet = new Set<HTMLElement>();
    const momentObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target as HTMLElement;
          const indexAttr = el.dataset.momentIndex;
          if (indexAttr !== undefined) {
            const idxNum = Number(indexAttr);
            setVisibleMoments((prev) =>
              prev[idxNum] ? prev : { ...prev, [idxNum]: true },
            );
          }
          if (!typedSet.has(el)) {
            typedSet.add(el);
            const t = window.setTimeout(() => {
              queue.push(el);
              processQueue();
            }, enqueueDelayMs);
            delayTimers.push(t);
          }
          momentObserver.unobserve(el);
        });
      },
      { threshold: 0.12 },
    );

    sectionRefs.current.forEach((el) => {
      if (el) momentObserver.observe(el);
    });

    const outroObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setOutroVisible(true);
            outroObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.35 },
    );

    if (outroRef.current) {
      outroObserver.observe(outroRef.current);
    }

    return () => {
      if (typingTimer !== null) window.clearTimeout(typingTimer);
      delayTimers.forEach((t) => window.clearTimeout(t));
      momentObserver.disconnect();
      outroObserver.disconnect();
      skipTypingRef.current = null;
    };
  }, [momentsCount, delayMs, variationMs, enqueueDelayMs]);

  return {
    visibleMoments,
    skipVisible,
    outroVisible,
    sectionRefs,
    outroRef,
    skipCurrent: () => skipTypingRef.current?.(),
  };
}
