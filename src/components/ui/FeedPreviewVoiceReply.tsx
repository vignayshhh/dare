"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Pause, Play } from "lucide-react";
import styles from "./FeedPreviewVoiceReply.module.css";

const bars = [6, 10, 16, 11, 21, 24, 13, 19, 9, 15, 23, 17, 12, 20, 14, 7];

let activePreviewAudio: HTMLAudioElement | null = null;

function formatTime(seconds: number) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function FeedPreviewVoiceReply({
  author,
  src,
  durationSeconds,
  transcript,
}: {
  author: string;
  src: string;
  durationSeconds: number;
  transcript: string;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [loadedDuration, setLoadedDuration] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const duration = loadedDuration ?? durationSeconds;
  const progress = duration > 0 ? Math.min(1, position / duration) : 0;

  useEffect(() => {
    const audio = audioRef.current;
    return () => {
      if (!audio) return;
      if (activePreviewAudio === audio) activePreviewAudio = null;
      audio.pause();
    };
  }, []);

  async function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || unavailable) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    setPlaybackError(false);
    if (activePreviewAudio && activePreviewAudio !== audio) {
      activePreviewAudio.pause();
    }
    activePreviewAudio = audio;
    if (audio.ended) audio.currentTime = 0;

    try {
      await audio.play();
    } catch {
      if (activePreviewAudio !== audio) return;
      activePreviewAudio = null;
      setPlaying(false);
      setPlaybackError(true);
    }
  }

  return (
    <div className={styles.voice}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(event) => {
          const next = event.currentTarget.duration;
          if (Number.isFinite(next) && next > 0) setLoadedDuration(next);
        }}
        onTimeUpdate={(event) => setPosition(event.currentTarget.currentTime)}
        onPlay={(event) => {
          if (activePreviewAudio === event.currentTarget) setPlaying(true);
          else event.currentTarget.pause();
        }}
        onPause={(event) => {
          if (event.currentTarget.paused) setPlaying(false);
        }}
        onEnded={(event) => {
          if (activePreviewAudio === event.currentTarget) activePreviewAudio = null;
          event.currentTarget.currentTime = 0;
          setPosition(0);
          setPlaying(false);
        }}
        onError={(event) => {
          if (activePreviewAudio === event.currentTarget) activePreviewAudio = null;
          setPlaying(false);
          setUnavailable(true);
        }}
      />
      <div className={styles.player} data-playing={playing}>
        <button
          type="button"
          className={styles.play}
          aria-label={`${playing ? "Pause" : "Play"} ${author}’s voice comment`}
          disabled={unavailable}
          onClick={() => void togglePlayback()}
        >
          {playing ? <Pause size={17} fill="currentColor" aria-hidden="true" /> : <Play size={17} fill="currentColor" aria-hidden="true" />}
        </button>
        <span className={styles.wave} aria-hidden="true">
          {bars.map((height, index) => (
            <span key={index} style={{ height }} data-played={index < progress * bars.length} />
          ))}
        </span>
        <span className={styles.time} aria-label="Time remaining">{formatTime(duration - position)}</span>
      </div>
      {(unavailable || playbackError) && (
        <p className={styles.error} role="status">
          {unavailable ? "Voice comment unavailable." : "Couldn’t play. Try again."}
        </p>
      )}
      {transcript && (
        <details className={styles.transcript}>
          <summary>Transcript <ChevronDown size={12} aria-hidden="true" /></summary>
          <p>{transcript}</p>
        </details>
      )}
    </div>
  );
}
