"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, FlipHorizontal2, Mic, Square } from "lucide-react";
import type { MediaKind } from "@/utils/mediaUpload";

export type ResponseMedia = { blob: Blob; type: MediaKind; cover?: Blob };

export function ResponseCapture({ mode, onClose, onCapture }: {
  mode: "camera" | "voice";
  onClose: () => void;
  onCapture: (media: ResponseMedia) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  const capture = useRef(onCapture);
  capture.current = onCapture;
  const [facing, setFacing] = useState<"user" | "environment">("environment");
  const [format, setFormat] = useState<"photo" | "video">("photo");
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    alive.current = true;
    let cancelled = false;
    setReady(false); setError("");
    async function open() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("Live capture isn’t available here. Go back and attach a file from your device.");
        const next = await navigator.mediaDevices.getUserMedia({
          video: mode === "camera" ? { facingMode: { ideal: facing } } : false,
          audio: mode === "voice" || format === "video",
        });
        if (cancelled) { next.getTracks().forEach((track) => track.stop()); return; }
        stream.current = next;
        if (video.current) { video.current.srcObject = next; await video.current.play(); }
        if (!cancelled) setReady(true);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof DOMException && cause.name === "NotAllowedError"
          ? "Access is off. Allow camera or microphone access in your device settings, or go back and attach a file."
          : cause instanceof Error ? cause.message : "Could not start capture. Try attaching a file instead.");
      }
    }
    void open();
    return () => {
      cancelled = true; alive.current = false;
      if (recorder.current?.state === "recording") { recorder.current.onstop = null; recorder.current.stop(); }
      stream.current?.getTracks().forEach((track) => track.stop());
      stream.current = null;
    };
  }, [mode, facing, format]);

  useEffect(() => {
    if (!recording) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((Date.now() - started) / 1000);
      setSeconds(elapsed);
      if (elapsed >= 60 && recorder.current?.state === "recording") recorder.current.stop();
    }, 250);
    const stopWhenHidden = () => { if (document.hidden && recorder.current?.state === "recording") recorder.current.stop(); };
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", stopWhenHidden); };
  }, [recording]);

  async function shutter() {
    if (!stream.current) return;
    if (recording) { recorder.current?.stop(); return; }
    setError("");
    try {
      if (mode === "camera" && format === "photo") {
        const source = video.current;
        if (!source?.videoWidth) throw new Error("The camera is still getting ready. Try again in a moment.");
        const canvas = document.createElement("canvas");
        canvas.width = source.videoWidth; canvas.height = source.videoHeight;
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not take this photo. Please try again.");
        context.drawImage(source, 0, 0);
        canvas.toBlob((blob) => { if (blob && alive.current) capture.current({ blob, type: "image" }); }, "image/jpeg", .92);
        return;
      }
      if (typeof MediaRecorder === "undefined") throw new Error("Recording isn’t supported here. Attach a recording from your device instead.");
      const type = mode === "voice" ? "audio" : "video";
      const candidates = type === "audio" ? ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"] : ["video/webm;codecs=vp8,opus", "video/mp4", "video/webm"];
      const mimeType = candidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
      const next = new MediaRecorder(stream.current, mimeType ? { mimeType } : undefined);
      const chunks: Blob[] = [];
      let size = 0;
      next.ondataavailable = (event) => {
        if (event.data.size) { chunks.push(event.data); size += event.data.size; }
        if (size >= 90 * 1024 * 1024 && next.state === "recording") next.stop();
      };
      next.onerror = () => { if (alive.current) { setRecording(false); setError("Recording failed. Please try again."); } };
      next.onstop = () => {
        if (!alive.current) return;
        setRecording(false);
        const blob = new Blob(chunks, { type: (next.mimeType || chunks[0]?.type || "").split(";")[0] });
        if (blob.size) capture.current({ blob, type });
        else setError("That recording was empty. Give it another go.");
      };
      recorder.current = next; next.start(500); setSeconds(0); setRecording(true);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Capture failed. Please try again."); }
  }

  return <section className="response-capture" aria-label={mode === "voice" ? "Record voice proof" : "Capture dare proof"}>
    <header className="response-header"><button aria-label="Back to response" onClick={onClose}><ArrowLeft size={23} /></button><span>{mode === "voice" ? "Voice proof" : "Camera"}</span><span className="response-capture-time">{recording ? `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}` : ""}</span></header>
    <div className="response-viewfinder">
      {mode === "camera" ? <video ref={video} autoPlay muted playsInline className={facing === "user" ? "response-mirrored" : ""} /> : <div className="response-voice"><Mic size={44} strokeWidth={1.3} /><h2>{recording ? "You’re on." : "Say it your way."}</h2><p>{recording ? "Tap stop when you’re done." : "Up to 60 seconds. Listen before sending."}</p><div className="response-wave" data-recording={recording}>{Array.from({ length: 29 }, (_, i) => <i key={i} style={{ height: `${12 + ((i * 17) % 43)}px`, animationDelay: `${i * 35}ms` }} />)}</div></div>}
      {!ready && !error && <p className="response-camera-message" role="status">Opening {mode === "camera" ? "camera" : "microphone"}…</p>}
      {error && <p className="response-camera-message" role="alert">{error}</p>}
    </div>
    <footer className="response-capture-controls">
      {mode === "camera" && <div className="response-mode">{(["photo", "video"] as const).map((item) => <button key={item} disabled={recording} aria-pressed={format === item} onClick={() => setFormat(item)}>{item === "photo" ? "Photo" : "Video"}</button>)}</div>}
      <div className="response-shutter-row"><span /> <button className="response-shutter" data-recording={recording} disabled={!ready} aria-label={recording ? "Stop recording" : mode === "voice" ? "Start voice recording" : format === "video" ? "Start video recording" : "Take photo"} onClick={() => void shutter()}>{recording ? <Square fill="currentColor" size={24} /> : <span />}</button>{mode === "camera" ? <button aria-label="Flip camera" disabled={recording} onClick={() => setFacing((value) => value === "user" ? "environment" : "user")}><FlipHorizontal2 size={24} /></button> : <span />}</div>
      <p>{mode === "camera" && format === "photo" ? "Take a photo. Make it undeniable." : "60 seconds max · You can retake it."}</p>
    </footer>
  </section>;
}
