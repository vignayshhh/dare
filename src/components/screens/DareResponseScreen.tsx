"use client";
import { useEffect, useState } from "react";
import type { DareEntity } from "@/backend/domain/entities/Dare";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { playResponseActions } from "@/stores/playResponseActions";
import { useContentStore } from "@/stores/useContentStore";
import { PlayResponseScreen, ResponseLoading } from "./PlayResponseScreen";

export function DareResponseScreen({ dareId, actorName = "Your friend", actorAvatar, onBack }: { dareId: string; actorName?: string; actorAvatar?: string; onBack: () => void }) {
  const userId = useAuthStore((state) => state.user?.id);
  const [dare, setDare] = useState<DareEntity | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setDare(null); setError("");
    playResponseActions.loadDare(dareId).then((value) => { if (active) setDare(value); }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Try again in a moment."); });
    return () => { active = false; };
  }, [dareId, attempt]);
  if (!dare) return <ResponseLoading error={error} onBack={onBack} onRetry={() => setAttempt((value) => value + 1)} />;
  const recipient = userId === dare.receiverId;
  return <PlayResponseScreen key={dare.id} kind="dare" prompt={dare.description} actorName={actorName} actorAvatar={actorAvatar} actorId={dare.challengerId} accepted={dare.state === "ACCEPTED"} readOnly={!recipient || !["SENT", "ACCEPTED"].includes(dare.state)} onBack={onBack}
    onAccept={async () => {
      if (!userId || !recipient) throw new Error("Only the person dared can accept this request.");
      const updated = await playResponseActions.acceptDare(dare.id, userId);
      setDare(updated);
    }}
    onPass={async () => {
      if (!userId || !recipient) throw new Error("Only the person dared can pass this request.");
      await playResponseActions.passDare(dare.id, userId);
    }}
    onSend={async ({ media }) => {
      if (!userId || !recipient || !media) throw new Error("Attach your proof before sending.");
      await playResponseActions.submitDare(dare.id, userId, media);
      useContentStore.getState().invalidateFeedRailCache(userId);
      void useContentStore.getState().loadDarePosts(true);
    }} />;
}
