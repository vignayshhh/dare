"use client";

import { useEffect, useRef, useState } from "react";
import { EVENT_VOICE_MAX_SECONDS } from "@/lib/eventMedia";

export type EventVoiceRecording = { blob: Blob; durationSeconds: number; file: File };

type Props = {
  onRecorded: (recording: EventVoiceRecording) => void;
  disabled?: boolean;
  maxSeconds?: number;
};

/** Small, dependency-free recorder used by Event voice moments and replies. */
export function EventVoiceRecorder({ onRecorded, disabled = false, maxSeconds = EVENT_VOICE_MAX_SECONDS }: Props) {
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  useEffect(() => () => { stop(); stream.current?.getTracks().forEach((track) => track.stop()); if (timer.current) clearInterval(timer.current); }, []);

  const start = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not supported here. You can upload an audio file instead.");
      return;
    }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream.current);
      chunks.current = [];
      next.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
      next.onstop = () => {
        const durationSeconds = Math.min(maxSeconds, Math.max(1, Math.round((Date.now() - startedAt.current) / 1000)));
        const blob = new Blob(chunks.current, { type: next.mimeType || "audio/webm" });
        const file = new File([blob], `event-voice-${Date.now()}.webm`, { type: blob.type });
        onRecorded({ blob, file, durationSeconds });
        stream.current?.getTracks().forEach((track) => track.stop());
        stream.current = null;
        setRecording(false);
      };
      recorder.current = next;
      startedAt.current = Date.now();
      setSeconds(0);
      setRecording(true);
      next.start();
      timer.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt.current) / 1000);
        setSeconds(elapsed);
        if (elapsed >= maxSeconds) stop();
      }, 250);
    } catch { setError("Microphone access was denied. Check your browser permissions and try again."); stream.current?.getTracks().forEach((track) => track.stop()); }
  };

  useEffect(() => { if (!recording && timer.current) { clearInterval(timer.current); timer.current = null; } }, [recording]);

  return <div className="event-voice-recorder" aria-live="polite">
    <button type="button" disabled={disabled} onClick={recording ? stop : start} aria-label={recording ? "Stop voice recording" : "Record a voice reply"}>
      {recording ? `Stop recording · ${seconds}s / ${maxSeconds}s` : "Record a voice reply"}
    </button>
    {error ? <p role="alert">{error}</p> : null}
  </div>;
}
