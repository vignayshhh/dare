"use client";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { playResponseActions } from "@/stores/playResponseActions";
import { PlayResponseScreen, ResponseLoading } from "./PlayResponseScreen";

interface DareCompletionScreenProps {
  challenge: { id: string; challengerId?: string; challenger: { name: string; avatar: string; username: string }; action: string };
  onBack: () => void;
  onSubmit: (proof: { type: "image" | "video" | "audio"; url: string; thumbnail?: string }) => void | Promise<void>;
  skipValidation?: boolean;
}

export function DareCompletionScreen({ challenge, onBack, onSubmit }: DareCompletionScreenProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setReady(false); setError("");
    playResponseActions.loadDare(challenge.id).then((dare) => {
      if (!active) return;
      if (dare.state !== "ACCEPTED" || dare.receiverId !== userId) throw new Error("This dare is no longer waiting for your proof.");
      setReady(true);
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load this dare."); });
    return () => { active = false; };
  }, [challenge.id, userId, attempt]);
  if (!ready) return <ResponseLoading error={error} onBack={onBack} onRetry={() => setAttempt((value) => value + 1)} />;
  return <PlayResponseScreen key={challenge.id} kind="dare" accepted prompt={challenge.action} actorName={challenge.challenger.name} actorAvatar={challenge.challenger.avatar} actorId={challenge.challengerId} onBack={onBack} onSend={async ({ media }) => {
    if (!userId || !media) throw new Error("Attach your proof before sending.");
    const proof = await playResponseActions.uploadProof(userId, media);
    await onSubmit(proof);
  }} />;
}
