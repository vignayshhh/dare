"use client";

import { useCirclesStore } from "@/stores/useCirclesStore";
import { getChatSource } from "@/lib/chatContext";
import { ChatSourceQuote } from "../circles/CircleChatScreen";

import { useState } from "react";
import { OptionalCardPhoto, uploadCardPhoto } from "../ui/OptionalCardPhoto";
import "./create-promise-cinematic.css";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  HeartHandshake,
  LoaderCircle,
  UserRound,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import {
  type PromiseAudience,
  useDramaStore,
} from "@/stores/useDramaStore";

function defaultDueValue() {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  date.setHours(21, 0, 0, 0);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function safeDueIso(value: string) {
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now()) {
    return parsed.toISOString();
  }
  return new Date(Date.now() + 60 * 60 * 1000).toISOString();
}

export function CreatePromiseScreen({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated?: () => void;
}) {
  const { user } = useAuthStore();
  const circle = useCirclesStore(state => state.circles.find(c => c.id === state.activeId));
  const [targetId, setTargetId] = useState("");
  const createPromise = useDramaStore((state) => state.createPromise);
  const [audience, setAudience] = useState<PromiseAudience>("self");
  const [promiseText, setPromiseText] = useState(() => getChatSource()?.body.slice(0, 280) || "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [targetLabel, setTargetLabel] = useState("");
  const [dueAt, setDueAt] = useState(defaultDueValue);
  const [status, setStatus] = useState<"idle" | "sending" | "posted">("idle");

  const [submitError, setSubmitError] = useState("");
  const canPost =
    status === "idle" &&
    Boolean(user?.id) &&
    promiseText.trim().length > 0 &&
    dueAt.trim().length > 0 && (audience !== "friend" || Boolean(targetId));

  const handleSubmit = async () => {
    if (!user?.id || !canPost) return;
    setStatus("sending");
    setSubmitError("");
    try {
    const photoUrl = await uploadCardPhoto(photoFile, user.id);
    await createPromise({
      photoUrl,
      promise: promiseText,
      audience,
      dueAt: safeDueIso(dueAt),
      targetLabel: audience === "friend" ? circle?.members.find(m => m.id === targetId)?.name || targetLabel : targetLabel,
      targetId: audience === "friend" ? targetId : undefined,
      maker: {
        id: user.id,
        name: user.displayName || user.username || "You",
        username: user.username,
        avatar: user.avatar || "",
      },
    });
    setStatus("posted");
    window.setTimeout(() => {
      onCreated?.();
    }, 520);
    } catch (error) {
      setStatus("idle");
      setSubmitError(error instanceof Error ? error.message : "Could not save. Try again.");
    }
  };

  return (
    <div className="promise-create-screen">
      <div className="promise-create-shell">
        <header className="promise-create-nav">
          <button type="button" onClick={onBack} className="promise-back" aria-label="Back"><ArrowLeft size={21} /></button>
          <span className="promise-nav-spacer" aria-hidden="true" />
        </header>
        <main className="promise-create-content">
          <div className="promise-create-heading"><p>Promise</p><h1>Make it count</h1></div>
          {getChatSource() && <ChatSourceQuote source={getChatSource()!} />}
          <section className="promise-create-section">
            <label htmlFor="promise-text" className="sr-only">The promise</label>
            <div className="promise-text-surface">
              <textarea id="promise-text" value={promiseText} onChange={e => setPromiseText(e.target.value)} placeholder="I promise to..." maxLength={280} disabled={status !== "idle"} />
              <span className="promise-character-count">{promiseText.length}/280</span>
            </div>
            <OptionalCardPhoto file={photoFile} onChange={setPhotoFile} accent="#c4b5fd" disabled={status !== "idle"} />
          </section>
          <section className="promise-create-section">
            <h2 className="promise-field-label">Who?s this promise for?</h2>
            <div className="promise-audiences" role="group" aria-label="Promise audience">
              {([
                ["self", UserRound, "Myself"], ["friend", HeartHandshake, "A friend"], ["crew", Users, "The crew"],
              ] as const).map(([itemAudience, Icon, label]) => (
                <button key={itemAudience} type="button" onClick={() => setAudience(itemAudience)} aria-pressed={audience === itemAudience} disabled={status !== "idle"} className="promise-audience">
                  <Icon size={17} aria-hidden="true" />{label}
                </button>
              ))}
            </div>
            {audience === "friend" && (
              <select aria-label="Promise recipient" className="promise-create-input promise-target" value={targetId} disabled={status !== "idle"} onChange={e => setTargetId(e.target.value)}>
                <option value="">Choose a Circle member</option>
                {circle?.members.filter(m => m.id !== user?.id).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            )}
            {audience === "crew" && <input aria-label="Crew name" value={targetLabel} onChange={e => setTargetLabel(e.target.value)} placeholder="Name your crew" maxLength={80} disabled={status !== "idle"} className="promise-create-input promise-target" />}
          </section>
          <section className="promise-create-section">
            <label htmlFor="promise-due" className="promise-field-label">Due by</label>
            <div className="promise-date-surface">
              <CalendarClock size={20} aria-hidden="true" />
              <input id="promise-due" type="datetime-local" value={dueAt} onChange={e => setDueAt(e.target.value)} disabled={status !== "idle"} />
            </div>
          </section>
          {submitError && <p role="alert" className="promise-submit-error">{submitError}</p>}
        </main>
        <footer className="promise-create-footer">
          <button type="button" disabled={!canPost} onClick={handleSubmit} className="promise-submit" aria-busy={status === "sending"}>
            {status === "posted" && <Check size={19} aria-hidden="true" />}
            {status === "sending" && <LoaderCircle size={19} className="promise-submit-spinner" aria-hidden="true" />}
            {status === "posted" ? "Promise made" : status === "sending" ? "Making your promise?" : "Make the promise"}
            {status === "idle" && <ArrowRight size={19} aria-hidden="true" />}
          </button>
        </footer>
      </div>
    </div>
  );
}
