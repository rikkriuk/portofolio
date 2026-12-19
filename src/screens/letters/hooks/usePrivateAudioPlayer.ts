import { useCallback, useEffect, useRef, useState } from "react";
import { fetchPrivateLetterAudioBlob, type LetterSong } from "../api/letterApi";

export function usePrivateAudioPlayer(song: LetterSong | null, token: string) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasAudioTrack, setHasAudioTrack] = useState(() =>
    Boolean(song && (song.title || song.artist)),
  );

  useEffect(() => {
    if (!song || (!song.title && !song.artist)) return;
    let cancelled = false;
    let objectUrl: string | null = null;
    const audioEl = audioRef.current;

    fetchPrivateLetterAudioBlob(token)
      .then((blob) => {
        if (cancelled || !audioEl) return;
        setHasAudioTrack(true);
        objectUrl = URL.createObjectURL(blob);
        audioEl.src = objectUrl;
        audioEl
          .play()
          .then(() => {
            if (!cancelled) setIsPlaying(true);
          })
          .catch(() => {
            // Autoplay blocked by browser policy; user can trigger manually
          });
      })
      .catch(() => {
        if (!cancelled) setHasAudioTrack(false);
      });

    return () => {
      cancelled = true;
      if (audioEl) {
        audioEl.pause();
        audioEl.removeAttribute("src");
        audioEl.load();
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [song, token]);

  const toggleAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, []);

  return { audioRef, isPlaying, hasAudioTrack, toggleAudio };
}
