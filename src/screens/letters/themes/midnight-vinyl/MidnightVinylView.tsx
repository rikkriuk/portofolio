import { useEffect, useMemo, useState } from "react";
import type { LetterContentResponse } from "../../api/letterApi";
import PrivateAudioDock from "../../components/PrivateAudioDock";
import { useEditorialTypingReveal } from "../../hooks/useEditorialTypingReveal";
import { usePrivateAudioPlayer } from "../../hooks/usePrivateAudioPlayer";
import { useScrollProgress } from "../../hooks/useScrollProgress";
import { playRustle } from "../../utils/audioFx";
import { mulberry32 } from "../../utils/seededRandom";
import { renderTextWithUlineAndChars } from "../../utils/textRenderer";
import "./midnight-vinyl.css";

interface MidnightVinylViewProps {
  letter: LetterContentResponse;
  token: string;
  onExit: () => void;
}

const MidnightVinylView = ({
  letter,
  token,
  onExit,
}: MidnightVinylViewProps) => {
  const [studyMode, setStudyMode] = useState(false);
  const [mainShown, setMainShown] = useState(false);
  const progressFillRef = useScrollProgress("height");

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
    delayMs: 28,
    variationMs: 14,
  });

  const motes = useMemo(() => {
    const rand = mulberry32(777);
    const count =
      typeof window !== "undefined" &&
      window.matchMedia("(max-width: 600px)").matches
        ? 10
        : 22;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      size: 2 + rand() * 3.5,
      left: `${4 + rand() * 92}%`,
      bottom: `${-5 - rand() * 15}%`,
      duration: `${10 + rand() * 12}s`,
      delay: `${rand() * -18}s`,
    }));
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
    <div className={`vinyl-stage ${studyMode ? "study-mode" : ""}`}>
      <div className="vinyl-grain" aria-hidden="true" />
      <div className="vinyl-vignette" aria-hidden="true" />

      <div className="gold-motes" aria-hidden="true">
        {motes.map((mote) => (
          <span
            key={mote.id}
            className="gold-mote"
            style={{
              width: `${mote.size}px`,
              height: `${mote.size}px`,
              left: mote.left,
              bottom: mote.bottom,
              animationDuration: mote.duration,
              animationDelay: mote.delay,
            }}
          />
        ))}
      </div>

      <div className="vinyl-progress-track">
        <div ref={progressFillRef} className="vinyl-progress-fill" />
      </div>

      <button
        type="button"
        className="vinyl-exit-btn"
        onClick={onExit}
        aria-label="Kembali ke portofolio"
      >
        ← Kembali
      </button>

      <button
        type="button"
        className="lamp-toggle"
        onClick={() => setStudyMode((prev) => !prev)}
        aria-pressed={studyMode}
        aria-label={
          studyMode ? "Kembali ke mode malam salon" : "Nyalakan lampu baca"
        }
      >
        <span className="lamp-orb" aria-hidden="true">
          {studyMode ? "☾" : "☀"}
        </span>
        <span className="lamp-label">
          {studyMode ? "Mode Malam" : "Lampu Baca"}
        </span>
      </button>

      <main className={`vinyl-main ${mainShown ? "show" : ""}`}>
        <header className="vinyl-hero">
          {kicker && (
            <div className="vinyl-kicker-row">
              <span className="vinyl-hairline" />
              <span className="vinyl-kicker">{kicker}</span>
              <span className="vinyl-hairline" />
            </div>
          )}

          {headline && (
            <h1 className="vinyl-title">
              {titleWords.map((word, idx) =>
                /\s+/.test(word) ? (
                  word
                ) : (
                  <span key={idx} style={{ animationDelay: `${0.2 + idx * 0.1}s` }}>
                    {word}
                  </span>
                ),
              )}
            </h1>
          )}

          {showDedication && (
            <p className="vinyl-dedication">{letter.recipientName}</p>
          )}

          <div className="vinyl-centerpiece">
            <div
              role="button"
              tabIndex={0}
              className={`turntable-box ${isPlaying ? "playing" : ""}`}
              onClick={hasAudioTrack ? toggleAudio : undefined}
              onKeyDown={(e) => {
                if (hasAudioTrack && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  toggleAudio();
                }
              }}
              aria-label={
                hasAudioTrack
                  ? isPlaying
                    ? "Jeda musik"
                    : "Putar musik"
                  : "Vinyl disc"
              }
            >
              <div className="vinyl-disc">
                <div className="vinyl-label">
                  {authorInitial && <span>{authorInitial}</span>}
                </div>
                <div className="vinyl-spindle" />
              </div>
              <div className="tonearm" aria-hidden="true" />
              {hasAudioTrack && (
                <span className="turntable-caption">
                  {isPlaying ? "PLAYING" : "PLAY"}
                </span>
              )}
            </div>

            {hasPostmark && (
              <div className="gold-postmark">
                <span>{postmarkTop}</span>
                <span className="big">{postmarkBig}</span>
                <span>{postmarkBottom}</span>
              </div>
            )}
          </div>
        </header>

        <div className="vinyl-chapters">
          {letter.moments.map((moment, index) => (
            <section
              key={index}
              ref={(el) => {
                sectionRefs.current[index] = el;
              }}
              data-moment-index={index}
              className={`vinyl-moment${moment.isClosing ? " closing" : ""}${
                visibleMoments[index] ? " visible" : ""
              }`}
            >
              <span className="vinyl-corner tl" aria-hidden="true" />
              <span className="vinyl-corner tr" aria-hidden="true" />
              <span className="vinyl-corner bl" aria-hidden="true" />
              <span className="vinyl-corner br" aria-hidden="true" />

              <div className="vinyl-chapter-bar">
                <span className="vinyl-chapter-num">
                  No. {String(index + 1).padStart(2, "0")}
                </span>
                <span className="vinyl-chapter-rule" />
                {index === 0 && stampText && (
                  <span className="vinyl-archive-badge">{stampText}</span>
                )}
                {moment.time && <time className="vinyl-time">{moment.time}</time>}
              </div>

              {moment.paragraphs.map((paragraphText, paragraphIndex) => (
                <p
                  key={paragraphIndex}
                  className={
                    index === 0 && paragraphIndex === 0 ? "greeting" : undefined
                  }
                >
                  {renderTextWithUlineAndChars(paragraphText, "vinyl-uline", "ch")}
                </p>
              ))}

              {moment.isClosing && closingSign && (
                <>
                  <div className="vinyl-sign-divider" aria-hidden="true">
                    ✦ ◆ ✦
                  </div>
                  <div className="vinyl-sign">{closingSign}</div>
                </>
              )}
            </section>
          ))}
        </div>

        <div
          ref={outroRef}
          className={`vinyl-outro ${outroVisible ? "visible" : ""}`}
        >
          {authorInitial && (
            <div className="wax-seal" aria-label="Inisial penulis">
              {authorInitial}
            </div>
          )}
          {outroText && <p>{outroText}</p>}
        </div>
      </main>

      {skipVisible && (
        <button
          type="button"
          className="vinyl-skip-btn"
          onClick={skipCurrent}
        >
          Tampilkan semua
        </button>
      )}

      <PrivateAudioDock
        song={letter.song}
        visible={hasAudioTrack}
        isPlaying={isPlaying}
        onToggle={toggleAudio}
        classes={{
          player: "vinyl-player",
          button: "vinyl-play-btn",
          eq: "vinyl-eq",
          info: "vinyl-track-meta",
        }}
      />

      <audio ref={audioRef} loop preload="none" />
    </div>
  );
};

export default MidnightVinylView;
