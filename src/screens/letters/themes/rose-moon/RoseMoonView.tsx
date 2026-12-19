import { useEffect, useMemo, useRef, useState } from "react";
import type { LetterContentResponse } from "../../api/letterApi";
import PrivateAudioDock from "../../components/PrivateAudioDock";
import { usePrivateAudioPlayer } from "../../hooks/usePrivateAudioPlayer";
import { playRustle } from "../../utils/audioFx";
import { mulberry32 } from "../../utils/seededRandom";
import { renderTextWithUlineAndChars } from "../../utils/textRenderer";
import "./rose-moon.css";

interface RoseMoonViewProps {
  letter: LetterContentResponse;
  token: string;
  onExit: () => void;
}

const TYPING_DELAY = 44;
const TYPING_VARIATION = 20;
const PETAL_COLORS = ["#e8b8c7", "#f3cdd9", "#d9c7e8", "#f0d4b1", "#d7b2c1"];

const RoseMoonView = ({ letter, token, onExit }: RoseMoonViewProps) => {
  const [nightMode, setNightMode] = useState(false);
  const [mainShown, setMainShown] = useState(false);
  const [skipVisible, setSkipVisible] = useState(false);
  const [outroVisible, setOutroVisible] = useState(false);
  const [visibleMoments, setVisibleMoments] = useState<Record<number, boolean>>({});

  const { audioRef, isPlaying, hasAudioTrack, toggleAudio } =
    usePrivateAudioPlayer(letter.song, token);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const moonRef = useRef<HTMLDivElement | null>(null);
  const moonShadowRef = useRef<HTMLDivElement | null>(null);
  const ribbonFillRef = useRef<HTMLDivElement | null>(null);
  const penRef = useRef<HTMLDivElement | null>(null);
  const outroRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Array<HTMLElement | null>>([]);
  const skipTypingRef = useRef<(() => void) | null>(null);

  const isSmallScreen =
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 600px)").matches;

  const petals = useMemo(() => {
    const rand = mulberry32(101);
    const count = isSmallScreen ? 12 : 30;
    return Array.from({ length: count }, (_, i) => {
      const size = 7 + rand() * 11;
      return {
        id: i,
        width: size,
        height: size * (0.62 + rand() * 0.2),
        left: `${rand() * 100}%`,
        background: PETAL_COLORS[i % PETAL_COLORS.length],
        sway: `${20 + rand() * 70}px`,
        tilt: `${180 + rand() * 260}deg`,
        duration: `${12 + rand() * 14}s`,
        delay: `${rand() * -26}s`,
        opacity: 0.34 + rand() * 0.34,
      };
    });
  }, [isSmallScreen]);

  const fireflies = useMemo(() => {
    const rand = mulberry32(202);
    const count = isSmallScreen ? 4 : 10;
    return Array.from({ length: count }, (_, i) => {
      const size = 3 + rand() * 3;
      return {
        id: i,
        size,
        left: `${rand() * 100}vw`,
        top: `${10 + rand() * 80}vh`,
        duration: `${3 + rand() * 3}s, ${8 + rand() * 6}s`,
        delay: `${rand() * -6}s`,
      };
    });
  }, [isSmallScreen]);

  const moonStars = useMemo(() => {
    const rand = mulberry32(303);
    const count = isSmallScreen ? 5 : 12;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      top: `${rand() * 100}%`,
      left: `${rand() * 100}%`,
      size: 2 + rand() * 3,
      delay: `${rand() * -3}s`,
      duration: `${2 + rand() * 2}s`,
    }));
  }, [isSmallScreen]);

  const nightStars = useMemo(() => {
    const rand = mulberry32(404);
    const count = isSmallScreen ? 12 : 28;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      size: 1 + rand() * 2.5,
      top: `${4 + rand() * 92}%`,
      left: `${3 + rand() * 94}%`,
      delay: `${rand() * -5}s`,
      duration: `${2.5 + rand() * 4}s`,
    }));
  }, [isSmallScreen]);

  const headline = (letter.recipientName || letter.title || "").trim();
  const titleWords = useMemo(() => headline.split(/(\s+)/), [headline]);

  const kicker = letter.kicker || "";
  const postmarkTop = letter.postmark?.top || "";
  const postmarkBig = letter.postmark?.big || "";
  const postmarkBottom = letter.postmark?.bottom || "";
  const hasPostmark = Boolean(postmarkTop || postmarkBig || postmarkBottom);
  const stampText = letter.stampText || "";
  const closingSign = letter.closingSign || "";
  const outroText = letter.outroText || "";
  const authorInitial = letter.authorInitial || "";

  useEffect(() => {
    window.scrollTo(0, 0);
    playRustle();
    const raf = requestAnimationFrame(() => setMainShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    let glowFrame: number | null = null;

    const updateMoonAndRibbon = () => {
      const root = document.documentElement;
      const ratio = root.scrollTop / (root.scrollHeight - root.clientHeight || 1);
      const clamped = Math.min(1, Math.max(0, ratio));

      if (ribbonFillRef.current) {
        ribbonFillRef.current.style.height = `${clamped * 100}%`;
      }
      if (moonShadowRef.current) {
        moonShadowRef.current.style.transform = `translateX(${-clamped * 100}%)`;
      }
    };

    const updateMoonLight = () => {
      const moonEl = moonRef.current;
      if (!moonEl) return;
      const moonRect = moonEl.getBoundingClientRect();
      const moonX = moonRect.left + moonRect.width / 2;
      const moonY = moonRect.top + moonRect.height / 2;
      const maxDistance = Math.max(window.innerWidth, window.innerHeight) * 0.6;

      sectionRefs.current.forEach((card) => {
        if (!card) return;
        const rect = card.getBoundingClientRect();
        const dx = moonX - rect.right;
        const dy = moonY - rect.top;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const closeness = Math.min(1, Math.max(0, 1 - distance / maxDistance));
        card.style.setProperty("--moon-glow", closeness.toFixed(3));
      });
    };

    const onScroll = () => {
      updateMoonAndRibbon();
      if (!glowFrame) {
        glowFrame = requestAnimationFrame(() => {
          updateMoonLight();
          glowFrame = null;
        });
      }
    };

    const onResize = () => updateMoonLight();

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    updateMoonAndRibbon();
    updateMoonLight();

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (glowFrame) cancelAnimationFrame(glowFrame);
    };
  }, [nightMode, letter.moments.length]);

  useEffect(() => {
    const queue: HTMLElement[] = [];
    let isTyping = false;
    let currentCharacter: HTMLElement | null = null;
    let currentCharacters: HTMLElement[] = [];
    let typingTimer: number | null = null;
    let scrollFrame: number | null = null;
    const delayTimers: number[] = [];

    const updatePenPosition = (character: HTMLElement | null) => {
      const pen = penRef.current;
      if (!pen || !character) return;
      const bounds = character.getBoundingClientRect();
      const pageX = bounds.left + window.scrollX;
      const pageY = bounds.top + window.scrollY;
      pen.style.transform = `translate(${pageX + bounds.width}px,${pageY - 6}px)`;
    };

    const syncPenAfterScroll = () => {
      if (!isTyping || !currentCharacter) return;
      updatePenPosition(currentCharacter);
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        updatePenPosition(currentCharacter);
        scrollFrame = null;
      });
    };

    window.addEventListener("scroll", syncPenAfterScroll, { passive: true });
    window.visualViewport?.addEventListener("scroll", syncPenAfterScroll, {
      passive: true,
    });

    const finishCurrent = () => {
      if (typingTimer !== null) {
        window.clearTimeout(typingTimer);
        typingTimer = null;
      }
      if (penRef.current) {
        penRef.current.classList.remove("active");
        penRef.current.classList.remove("lifting");
      }
      currentCharacter = null;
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

      if (penRef.current) {
        penRef.current.classList.add("active");
      }
      setSkipVisible(true);

      const step = () => {
        if (idx >= currentCharacters.length) {
          finishCurrent();
          return;
        }
        const character = currentCharacters[idx];
        currentCharacter = character;
        character.classList.add("seen");
        if (penRef.current) {
          penRef.current.classList.toggle(
            "lifting",
            (character.textContent || "").trim() === "",
          );
        }
        updatePenPosition(character);
        idx += 1;
        typingTimer = window.setTimeout(
          step,
          TYPING_DELAY + Math.random() * TYPING_VARIATION,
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
            }, 650);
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
      { threshold: 0.4 },
    );
    if (outroRef.current) {
      outroObserver.observe(outroRef.current);
    }

    return () => {
      window.removeEventListener("scroll", syncPenAfterScroll);
      window.visualViewport?.removeEventListener("scroll", syncPenAfterScroll);
      if (typingTimer !== null) window.clearTimeout(typingTimer);
      if (scrollFrame !== null) cancelAnimationFrame(scrollFrame);
      delayTimers.forEach((t) => window.clearTimeout(t));
      momentObserver.disconnect();
      outroObserver.disconnect();
      skipTypingRef.current = null;
    };
  }, [letter.moments.length]);

  const toggleNightMode = () => setNightMode((prev) => !prev);

  return (
    <div
      ref={stageRef}
      className={`letter-stage ${nightMode ? "night-mode" : ""}`}
    >
      <div className="letter-vignette" />
      <div className="blob blob-a" />
      <div className="blob blob-b" />

      <div className="night-stars" aria-hidden="true">
        {nightStars.map((star) => (
          <span
            key={star.id}
            className="night-star"
            style={{
              width: `${star.size}px`,
              height: `${star.size}px`,
              top: star.top,
              left: star.left,
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
          />
        ))}
      </div>

      <div className="petals">
        {petals.map((petal) => (
          <div
            key={petal.id}
            className="petal"
            style={
              {
                width: `${petal.width}px`,
                height: `${petal.height}px`,
                left: petal.left,
                background: petal.background,
                animationDuration: petal.duration,
                animationDelay: petal.delay,
                opacity: petal.opacity,
                "--sway": petal.sway,
                "--tilt": petal.tilt,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {fireflies.map((firefly) => (
        <div
          key={firefly.id}
          className="firefly"
          style={{
            width: `${firefly.size}px`,
            height: `${firefly.size}px`,
            left: firefly.left,
            top: firefly.top,
            animationDuration: firefly.duration,
            animationDelay: firefly.delay,
          }}
        />
      ))}

      <div className="ribbon-track">
        <div ref={ribbonFillRef} className="ribbon-fill" />
      </div>

      <button
        type="button"
        className="letter-exit-btn"
        onClick={onExit}
        aria-label="Kembali ke portofolio"
      >
        ← kembali
      </button>

      <div
        className="moon-wrap"
        role="button"
        tabIndex={0}
        aria-label={nightMode ? "Matikan mode malam" : "Nyalakan mode malam"}
        aria-pressed={nightMode}
        onClick={toggleNightMode}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleNightMode();
          }
        }}
      >
        <div className="moon-halo" />
        <div ref={moonRef} className="moon">
          <div ref={moonShadowRef} className="moon-shadow" />
          <div
            className="moon-crater"
            style={{ width: "10px", height: "10px", top: "14px", left: "12px" }}
          />
          <div
            className="moon-crater"
            style={{ width: "6px", height: "6px", top: "30px", left: "30px" }}
          />
          <div
            className="moon-crater"
            style={{ width: "8px", height: "8px", top: "20px", left: "38px" }}
          />
        </div>
        <div className="moon-stars">
          {moonStars.map((star) => (
            <div
              key={star.id}
              className="star"
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: star.delay,
                animationDuration: star.duration,
              }}
            />
          ))}
        </div>
        <span className="moon-hint">
          {nightMode ? "mode malam aktif" : "klik bulan"}
        </span>
      </div>

      <main className={`letter-main ${mainShown ? "show" : ""}`}>
        <div className="moon-ray" aria-hidden="true" />
        <div className="hero">
          {kicker && <div className="kicker">{kicker}</div>}
          <svg className="bow" viewBox="0 0 64 30" fill="none">
            <path
              d="M32 15c-6-14-26-12-26 0s20 14 26 0zm0 0c6-14 26-12 26 0s-20 14-26 0z"
              fill="#f3cdd9"
            />
            <path
              d="M32 15c-6-14-26-12-26 0s20 14 26 0zm0 0c6-14 26-12 26 0s-20 14-26 0z"
              stroke="#d98fa3"
              strokeWidth="1.4"
              fill="none"
            />
            <circle cx="32" cy="15" r="4" fill="#d98fa3" />
          </svg>
          <h1>
            {titleWords.map((word, idx) =>
              /\s+/.test(word) ? (
                word
              ) : (
                <span key={idx} style={{ animationDelay: `${0.3 + idx * 0.12}s` }}>
                  {word}
                </span>
              ),
            )}
          </h1>
          {hasPostmark && (
            <div className="postmark">
              <span>{postmarkTop}</span>
              <span className="big">{postmarkBig}</span>
              <span>{postmarkBottom}</span>
            </div>
          )}
        </div>

        <div className="torn">
          <svg viewBox="0 0 400 14" preserveAspectRatio="none">
            <polygon
              points="0,0 10,10 20,2 30,12 40,3 50,11 60,1 70,9 80,4 90,13 100,2 110,10 120,3 130,12 140,1 150,9 160,4 170,13 180,2 190,10 200,3 210,12 220,1 230,9 240,4 250,13 260,2 270,10 280,3 290,12 300,1 310,9 320,4 330,13 340,2 350,10 360,3 370,12 380,1 390,9 400,0 400,14 0,14"
              fill={nightMode ? "#0e111b" : "#fbf3f6"}
            />
          </svg>
        </div>
        <div
          className="tape"
          style={{ top: "-10px", left: "20px", transform: "rotate(-6deg)" }}
        />

        <div className="thread">
          {letter.moments.map((moment, index) => (
            <section
              key={index}
              ref={(el) => {
                sectionRefs.current[index] = el;
              }}
              data-moment-index={index}
              className={`moment${moment.isClosing ? " closing" : ""}${
                index === 0 ? " dogear" : ""
              }${visibleMoments[index] ? " visible" : ""}`}
            >
              {index % 2 === 1 && (
                <div className="scroll-doodle" aria-hidden="true" />
              )}

              <div className="moonbeam" aria-hidden="true" />

              {index === 0 && (
                <>
                  <div
                    className="inkspot"
                    style={{
                      width: "60px",
                      height: "60px",
                      top: "-10px",
                      left: "-14px",
                    }}
                  />
                  <div
                    className="stain"
                    style={{
                      width: "46px",
                      height: "46px",
                      bottom: "8px",
                      right: "14px",
                    }}
                  />
                  {stampText && (
                    <div className="paper-stamp" aria-hidden="true">
                      {stampText}
                    </div>
                  )}
                </>
              )}

              {moment.time && <time>{moment.time}</time>}

              {moment.paragraphs.map((paragraphText, paragraphIndex) => (
                <p
                  key={paragraphIndex}
                  className={
                    index === 0 && paragraphIndex === 0 ? "greeting" : undefined
                  }
                >
                  {renderTextWithUlineAndChars(paragraphText)}
                </p>
              ))}

              {moment.isClosing && (
                <>
                  {closingSign && <div className="sign">{closingSign}</div>}
                  <div className="paper-doodle" aria-hidden="true" />
                </>
              )}
            </section>
          ))}
        </div>

        <div
          ref={outroRef}
          className={`outro ${outroVisible ? "visible" : ""}`}
        >
          <div className="envelope-close" />
          {outroText && <p>{outroText}</p>}
          {authorInitial && (
            <div className="author-initial" aria-label="Inisial penulis">
              {authorInitial}
            </div>
          )}
        </div>
      </main>

      <div ref={penRef} className="pen-cursor" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24">
          <g transform="rotate(-40 12 12)">
            <path
              d="M4 20l2.2-6.2L15 5l4 4-8.8 8.8L4 20z"
              fill="#fffaf9"
              stroke="#4a3242"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
            <path d="M13.2 6.8l4 4" stroke="#4a3242" strokeWidth="1.1" />
          </g>
        </svg>
      </div>

      <button
        type="button"
        className={`skip-typing ${skipVisible ? "" : "hidden-input"}`}
        onClick={() => skipTypingRef.current?.()}
      >
        Lewati tulisan
      </button>

      <PrivateAudioDock
        song={letter.song}
        visible={hasAudioTrack}
        isPlaying={isPlaying}
        onToggle={toggleAudio}
        classes={{
          player: "letter-player",
          button: "letter-play-btn",
          eq: "eq",
          info: "letter-track-info",
        }}
      />

      <audio ref={audioRef} loop preload="none" />
    </div>
  );
};

export default RoseMoonView;
