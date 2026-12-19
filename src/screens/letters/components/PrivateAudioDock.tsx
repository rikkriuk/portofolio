import type { LetterSong } from "../api/letterApi";

interface PrivateAudioDockProps {
  song: LetterSong | null;
  visible: boolean;
  isPlaying: boolean;
  onToggle: () => void;
  classes: {
    player: string;
    button: string;
    eq: string;
    info: string;
  };
}

const PrivateAudioDock = ({
  song,
  visible,
  isPlaying,
  onToggle,
  classes,
}: PrivateAudioDockProps) => {
  if (!song || !visible) return null;

  return (
    <div className={`${classes.player} ${isPlaying ? "playing" : ""}`}>
      <button
        type="button"
        className={classes.button}
        aria-label={isPlaying ? "Jeda musik" : "Putar musik"}
        title={isPlaying ? "Jeda musik" : "Putar musik"}
        onClick={onToggle}
      >
        {isPlaying ? "❚❚" : "▶"}
      </button>
      <div className={classes.eq}>
        <span />
        <span />
        <span />
        <span />
      </div>
      <div className={classes.info}>
        <b>{song.title}</b>
        <span>{song.artist}</span>
      </div>
    </div>
  );
};

export default PrivateAudioDock;
