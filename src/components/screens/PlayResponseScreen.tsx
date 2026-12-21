"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Camera, Check, ImagePlus, Mic, RotateCcw, Send, X } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { validateMediaSelection } from "@/utils/mediaUpload";
import { ResponseCapture, type ResponseMedia } from "./ResponseCapture";
import "./play-response.css";

export type PlayResponseScreenProps = {
  kind: "truth" | "dare";
  prompt: string;
  actorName: string;
  actorAvatar?: string;
  actorId?: string;
  preview?: boolean;
  accepted?: boolean;
  readOnly?: boolean;
  existingAnswer?: string;
  onBack: () => void;
  onAccept?: () => Promise<void>;
  onPass?: () => Promise<void>;
  onSend: (response: { answer: string; media?: ResponseMedia }) => Promise<void>;
};

export function PlayResponseScreen({ kind, prompt, actorName, actorAvatar, actorId, preview = false, accepted = false, readOnly = false, existingAnswer, onBack, onAccept, onPass, onSend }: PlayResponseScreenProps) {
  const [stage, setStage] = useState<"invite" | "compose" | "review" | "sent" | "passed">(kind === "dare" && !accepted && !readOnly ? "invite" : "compose");
  const [answer, setAnswer] = useState(existingAnswer || "");
  const [media, setMedia] = useState<(ResponseMedia & { url: string }) | undefined>();
  const [capture, setCapture] = useState<"camera" | "voice" | null>(null);
  const [cover, setCover] = useState<{ blob: Blob; url: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmExit, setConfirmExit] = useState(false);
  const [confirmPass, setConfirmPass] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const coverFile = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLDialogElement>(null);
  const sending = useRef(false);
  const mounted = useRef(true);
  const done = stage === "sent" || stage === "passed";

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => () => { if (media) URL.revokeObjectURL(media.url); }, [media]);
  useEffect(() => () => { if (cover) URL.revokeObjectURL(cover.url); }, [cover]);
  useEffect(() => {
    if ((confirmExit || confirmPass) && !confirmation.current?.open) confirmation.current?.showModal();
  }, [confirmExit, confirmPass]);

  async function send() {
    if (sending.current || readOnly || (kind === "truth" ? !answer.trim() : !media)) return;
    sending.current = true; setBusy(true); setError("");
    try {
      await onSend({ answer: answer.trim(), media: media && cover ? { ...media, cover: cover.blob } : media });
      if (mounted.current) { setConfirmExit(false); setConfirmPass(false); setStage("sent"); }
    } catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : "Could not send. Your response is still here—try again."); }
    finally { sending.current = false; if (mounted.current) setBusy(false); }
  }
  async function chooseMedia(value: ResponseMedia) {
    setCapture(null); setError(""); setBusy(true);
    try {
      const result = await validateMediaSelection(value.blob, "dare-proof", value.type);
      if (!result.valid) throw new Error(result.error || "Choose a different file.");
      if (mounted.current) { setCover(undefined); setMedia({ ...value, url: URL.createObjectURL(value.blob) }); setStage("review"); }
    } catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : "This file could not be opened."); }
    finally { if (mounted.current) setBusy(false); }
  }
  async function accept() {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError("");
    try {
      await onAccept?.();
      setStage("compose");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not accept. Try again."); }
    finally { sending.current = false; setBusy(false); }
  }
  async function pass() {
    if (sending.current) return;
    sending.current = true; setBusy(true); setError("");
    try { await onPass?.(); setConfirmPass(false); setStage("passed"); }
    catch (cause) { setConfirmPass(false); setError(cause instanceof Error ? cause.message : "Could not pass. Try again."); }
    finally { sending.current = false; setBusy(false); }
  }
  function back() {
    if (busy) return;
    if (stage === "review") { setStage("compose"); return; }
    if (!done && !readOnly && (answer.trim() || media)) { setConfirmExit(true); return; }
    onBack();
  }

  return <main className="play-response" data-kind={kind}>
    {capture ? <ResponseCapture mode={capture} onClose={() => setCapture(null)} onCapture={(value) => void chooseMedia(value)} /> : <div className="response-shell">
      <header className="response-header"><button aria-label="Back" disabled={busy} onClick={back}><ArrowLeft size={23} /></button><span>{done ? kind === "truth" ? "Truth" : "Dare" : stage === "review" ? "Your response" : kind === "truth" ? "Answer a truth" : stage === "invite" ? "You’ve been dared" : "Complete the dare"}</span>{preview ? <span className="response-preview-tag">Preview</span> : <span />}</header>
      <div className="response-content">
        {done ? <div className="response-success" role="status"><div className="response-success-mark"><Check size={42} strokeWidth={1.5} /></div><p className="response-eyebrow">{stage === "passed" ? "Your call. Always." : kind === "truth" ? "Honesty looks good on you." : "You actually did that."}</p><h1>{stage === "passed" ? "No pressure.\nNext one?" : kind === "truth" ? "Truth, told." : "Dare, done."}</h1><p>{preview ? "Preview complete. Nothing was posted." : stage === "passed" ? "You passed this one. There’s always another round." : "Your response is in. Your circle takes it from here."}</p></div> : <>
          <div className="response-person"><Avatar src={actorAvatar} alt={actorName} userId={actorId} size={38} /><div><strong>{actorName}</strong><span>{kind === "truth" ? "has a question for you" : "put you up to this"}</span></div></div>
          <div className="response-prompt"><p className="response-eyebrow">{kind === "truth" ? "The truth" : "The dare"}</p><h1>{prompt}</h1></div>
          {readOnly ? <div className="response-readonly"><p className="response-eyebrow">{existingAnswer ? "The answer" : "Already handled"}</p><p>{existingAnswer || "This request is no longer waiting for a response from you."}</p></div> : stage === "invite" ? <div className="response-invite-note"><Camera size={20} /><div><strong>Your pace. One good story.</strong><p>Capture a photo, a video or a voice note as proof. Send it when you?re ready.</p></div></div> : kind === "truth" ? <div className="response-writing"><label htmlFor="truth-response">{stage === "review" ? "Your answer" : "Your side of the story"}</label>{stage === "review" ? <div className="response-answer">{answer}</div> : <textarea id="truth-response" value={answer} maxLength={4000} onChange={(event) => setAnswer(event.target.value)} placeholder="Okay, so here’s the truth…" disabled={busy} />}<div className="response-writing-meta"><span>{stage === "review" ? "Ready for the group chat energy?" : "Be honest. Be you."}</span><span>{answer.length.toLocaleString()} / 4,000</span></div></div> : media ? <div className="response-proof"><div className="response-proof-heading"><span>Your proof</span><button disabled={busy} onClick={() => { setMedia(undefined); setStage("compose"); }}><RotateCcw size={14} /> Replace</button></div><div className="response-media">{media.type === "image" ? <img src={media.url} alt="Your dare proof, ready to review" /> : media.type === "video" ? <video src={media.url} controls playsInline /> : <div className="response-audio-preview"><Mic size={36} strokeWidth={1.4} /><p>Your voice. Your proof.</p><audio src={media.url} controls /></div>}</div></div> : <div className="response-attachments"><p className="response-section-label">Make it a moment.</p><button className="response-camera-choice" disabled={busy} onClick={() => setCapture("camera")}><Camera size={30} strokeWidth={1.4} /><span><strong>Open camera</strong><small>Photo or video. Proof you were there.</small></span><ArrowUpRight size={23} /></button><div className="response-secondary-choices"><button disabled={busy} onClick={() => file.current?.click()}><ImagePlus size={23} strokeWidth={1.5} /><strong>Attach media</strong><small>From your gallery</small></button><button disabled={busy} onClick={() => setCapture("voice")}><Mic size={23} strokeWidth={1.5} /><strong>Record voice</strong><small>Say it out loud</small></button></div><p className="response-upload-hint">Photos, video or audio · up to 100 MB</p></div>}
          {media?.type === "video" && !done && <div className="response-cover"><button disabled={busy} onClick={() => coverFile.current?.click()}>{cover ? <img src={cover.url} alt="Video cover" /> : <ImagePlus size={18} />}<span>{cover ? "Change cover" : "Add a cover"}<small>Optional · the first thing your circle sees</small></span></button>{cover && <button disabled={busy} aria-label="Remove cover" onClick={() => setCover(undefined)}><X size={18} /></button>}</div>}
          {error && <p className="response-error" role="alert">{error}</p>}
        </>}
      </div>
      <footer className="response-footer">
        {done || readOnly ? <button className="response-primary" onClick={onBack}>Back to Activity</button> : stage === "invite" ? <><button className="response-primary" disabled={busy} onClick={() => void accept()}>{busy ? "Accepting…" : "I’m in"}<ArrowUpRight size={19} /></button><button className="response-text-button" disabled={busy} onClick={() => setConfirmPass(true)}>Pass this dare</button></> : <>
          <p className="response-audience">{preview ? "Just a preview. Only you can see this." : "Shared with your circle when you send."}</p>
          <button className="response-primary" disabled={busy || (kind === "truth" ? !answer.trim() : !media)} onClick={() => stage === "review" ? void send() : setStage("review")}>{busy ? "Sending…" : stage === "review" ? kind === "truth" ? "Send my truth" : "Send proof" : "Review response"}{stage === "review" ? <Send size={17} /> : <ArrowUpRight size={19} />}</button>
          {kind === "truth" && stage === "compose" && <button className="response-text-button" disabled={busy} onClick={() => setConfirmPass(true)}>I’ll pass on this one</button>}
        </>}
      </footer>
      <input ref={coverFile} type="file" accept="image/*" hidden aria-label="Choose video cover" onChange={async (event) => { const selected = event.target.files?.[0]; event.target.value = ""; if (!selected) return; setBusy(true); setError(""); try { const result = await validateMediaSelection(selected, "dare-proof", "image"); if (!selected.type.startsWith("image/") || !result.valid) throw new Error(result.error || "Choose a photo for your cover."); if (mounted.current) setCover({ blob: selected, url: URL.createObjectURL(selected) }); } catch (cause) { if (mounted.current) setError(cause instanceof Error ? cause.message : "Could not open this cover."); } finally { if (mounted.current) setBusy(false); } }} />
      <input ref={file} type="file" accept="image/*,video/*,audio/*" hidden aria-label="Attach dare proof" onChange={(event) => { const selected = event.target.files?.[0]; event.target.value = ""; if (selected) void chooseMedia({ blob: selected, type: selected.type.startsWith("video/") ? "video" : selected.type.startsWith("audio/") ? "audio" : "image" }); }} />
    </div>}
    {(confirmExit || confirmPass) && <dialog ref={confirmation} className="response-dialog-backdrop" aria-labelledby="response-confirm-title" onCancel={(event) => { event.preventDefault(); if (!busy) { setConfirmExit(false); setConfirmPass(false); } }}><section className="response-dialog"><button className="response-dialog-close" autoFocus disabled={busy} aria-label="Close confirmation" onClick={() => { setConfirmExit(false); setConfirmPass(false); }}><X size={21} /></button><h2 id="response-confirm-title">{confirmExit ? "Leave this response?" : "Sit this one out?"}</h2><p>{confirmExit ? "Your unsent response will be lost." : "Totally your call. This will mark the request as passed."}</p><button className="response-primary" disabled={busy} onClick={() => confirmExit ? onBack() : void pass()}>{busy ? "Saving…" : confirmExit ? "Leave response" : "Pass this one"}</button><button className="response-text-button" disabled={busy} onClick={() => { setConfirmExit(false); setConfirmPass(false); }}>Keep going</button></section></dialog>}
  </main>;
}

export function ResponseLoading({ error, onBack, onRetry }: { error?: string; onBack: () => void; onRetry: () => void }) {
  return <main className="play-response"><div className="response-shell"><header className="response-header"><button aria-label="Back" onClick={onBack}><ArrowLeft size={23} /></button><span>Response</span><span /></header><div className="response-loading" role={error ? "alert" : "status"}><h1>{error ? "Couldn’t open this one." : "Getting your prompt…"}</h1>{error && <><p>{error}</p><button className="response-primary" onClick={onRetry}>Try again</button></>}</div></div></main>;
}
