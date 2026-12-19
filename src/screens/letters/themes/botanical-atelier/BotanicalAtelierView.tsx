import { useEffect, useMemo, useState } from "react";
import type { LetterContentResponse } from "../../api/letterApi";
import PrivateAudioDock from "../../components/PrivateAudioDock";
import { useEditorialTypingReveal } from "../../hooks/useEditorialTypingReveal";
import { usePrivateAudioPlayer } from "../../hooks/usePrivateAudioPlayer";
import { useScrollProgress } from "../../hooks/useScrollProgress";
import { playRustle } from "../../utils/audioFx";
import { mulberry32 } from "../../utils/seededRandom";
import { renderTextWithUlineAndChars } from "../../utils/textRenderer";
import "./botanical-atelier.css";

interface BotanicalAtelierViewProps {
  letter: LetterContentResponse;
  token: string;
  onExit: () => void;
}

const LEAF_PALETTE = ["#9eb39f", "#c9d4be", "#dbb8a8", "#8fa691"];

const BotanicalAtelierView = ({
  letter,
  token,
  onExit,
}: BotanicalAtelierViewProps) => {
  const [twilightMode, setTwilightMode] = useState(false);
  const [mainShown, setMainShown] = useState(false);
  const silkFillRef = useScrollProgress("width");

  const { audioRef, isPlaying, hasAudioTrack, toggleAudio } =
    usePrivateAudioPlayer(letter.song, token);

  const {
    visibleMoments,
    skipVisible,
    outroVisible,
    sectionRefs,
    outroRef,
    skipCurrent,
  } = useEditorialTypingReveal(letter.moments.length, {
    delayMs: 30,
    variationMs: 14,
  });

  const leaves = useMemo(() => {
    const rand = mulberry32(515);
    const count =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 600px)").matches
        ? 8
        : 18;
    return Array.from({ length: count }, (_, i) => {
      const size = 8 + rand() * 9;
      return {
        id: i,
        width: size,
        height: size * 0.65,
        left: `${rand() * 100}%`,
        background: LEAF_PALETTE[i % LEAF_PALETTE.length],
        drift: `${22 + rand() * 48}px`,
        duration: `${15 + rand() * 12}s`,
        delay: `${rand() * -20}s`,
        opacity: 0.3 + rand() * 0.3,
      };
    });
  }, []);

  const headline = (letter.title || letter.recipientName || "").trim();
  const showDedication =
    Boolean(letter.recipientName?.trim()) &&
    letter.recipientName.trim().toLowerCase() !== headline.toLowerCase();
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

  return (
    <div className={`atelier-stage ${twilightMode ? "twilight-mode" : ""}`}>
      <div className="komorebi komorebi-a" aria-hidden="true" />
      <div className="komorebi komorebi-b" aria-hidden="true" />

      <div className="leaves-layer" aria-hidden="true">
        {leaves.map((leaf) => (
          <span
            key={leaf.id}
            className="leaf-mote"
            style={
              {
                width: `${leaf.width}px`,
                height: `${leaf.height}px`,
                left: leaf.left,
                background: leaf.background,
                animationDuration: leaf.duration,
                animationDelay: leaf.delay,
                opacity: leaf.opacity,
                "--drift": leaf.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      <div className="silk-track">
        <div ref={silkFillRef} className="silk-fill" />
      </div>

      <button
        type="button"
        className="atelier-exit-btn"
        onClick={onExit}
        aria-label="Kembali ke portofolio"
      >
        ← kembali
      </button>

      <button
        type="button"
        className="dusk-toggle"
        onClick={() => setTwilightMode((prev) => !prev)}
        aria-pressed={twilightMode}
        aria-label={
          twilightMode ? "Beralih ke mode pagi terang" : "Beralih ke mode senja"
        }
      >
        <span className="dusk-seal" aria-hidden="true">
          {twilightMode ? "☀" : "🌿"}
        </span>
        <span className="dusk-label">
          {twilightMode ? "Pagi Terang" : "Mode Senja"}
        </span>
      </button>

      <main className={`atelier-main ${mainShown ? "show" : ""}`}>
        <header className="atelier-hero">
          <svg
            className="botanical-sprig"
            viewBox="0 0 90 54"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M14 44 C30 34, 44 24, 72 10"
              stroke="var(--b-sage)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M32 33 C25 22, 34 14, 41 25"
              stroke="var(--b-sage)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M46 25 C46 13, 57 12, 57 22"
              stroke="var(--b-sage)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <path
              d="M52 24 C63 26, 67 34, 57 34"
              stroke="var(--b-terra)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>

          {kicker && <div className="atelier-kicker">{kicker}</div>}

          {headline && (
            <h1 className="atelier-title">
              {titleWords.map((word, idx) =>
                /\s+/.test(word) ? (
                  word
                ) : (
                  <span key={idx} style={{ animationDelay: `${0.25 + idx * 0.1}s` }}>
                    {word}
                  </span>
                ),
              )}
            </h1>
          )}

          {showDedication && (
            <p className="atelier-recipient">{letter.recipientName}</p>
          )}

          {hasPostmark && (
            <div className="hanko-date">
              <span>{postmarkTop}</span>
              <span className="big">{postmarkBig}</span>
              <span>{postmarkBottom}</span>
            </div>
          )}
        </header>

        <div className="botanical-rail">
          {letter.moments.map((moment, index) => (
            <section
              key={index}
              ref={(el) => {
                sectionRefs.current[index] = el;
              }}
              data-moment-index={index}
              className={`atelier-moment${moment.isClosing ? " closing" : ""}${
                visibleMoments[index] ? " visible" : ""
              }`}
            >
              {index === 0 && stampText && (
                <div className="hanko-vertical" aria-hidden="true">
                  {stampText}
                </div>
              )}

              {moment.time && <time className="atelier-time">{moment.time}</time>}

              {moment.paragraphs.map((paragraphText, paragraphIndex) => (
                <p
                  key={paragraphIndex}
                  className={
                    index === 0 && paragraphIndex === 0 ? "greeting" : undefined
                  }
                >
                  {renderTextWithUlineAndChars(
                    paragraphText,
                    "atelier-uline",
                    "ch",
                  )}
                </p>
              ))}

              {moment.isClosing && closingSign && (
                <div className="atelier-sign">{closingSign}</div>
              )}
            </section>
          ))}
        </div>

        <div
          ref={outroRef}
          className={`atelier-outro ${outroVisible ? "visible" : ""}`}
        >
          {authorInitial && (
            <div className="atelier-chop" aria-label="Inisial penulis">
              {authorInitial}
            </div>
          )}
          {outroText && <p>{outroText}</p>}
        </div>
      </main>

      {skipVisible && (
        <button
          type="button"
          className="atelier-skip-btn"
          onClick={skipCurrent}
        >
          Lewati tulisan
        </button>
      )}

      <PrivateAudioDock
        song={letter.song}
        visible={hasAudioTrack}
        isPlaying={isPlaying}
        onToggle={toggleAudio}
        classes={{
          player: "atelier-player",
          button: "atelier-play-btn",
          eq: "atelier-eq",
          info: "atelier-track-info",
        }}
      />

      <audio ref={audioRef} loop preload="none" />
    </div>
  );
};

export default BotanicalAtelierView;
