"use client";
import { useEffect, useState } from "react";
import { useTruthStore } from "@/stores/useTruthStore";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useProfileDataStore } from "@/stores/profileDataStore";
import { useContentStore } from "@/stores/useContentStore";
import { PlayResponseScreen, ResponseLoading } from "./PlayResponseScreen";

export function TruthAnswerScreen({ truthId, actorName, actorAvatar, onBack }: { truthId: string; actorName?: string; actorAvatar?: string; onBack: () => void }) {
  const userId = useAuthStore((state) => state.user?.id);
  const getTruth = useTruthStore((state) => state.getTruth);
  const answerTruth = useTruthStore((state) => state.answerTruth);
  const refuseTruth = useTruthStore((state) => state.refuseTruth);
  const profiles = useProfileDataStore((state) => state.userProfiles);
  const [truth, setTruth] = useState<Awaited<ReturnType<typeof getTruth>>>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setTruth(null); setError("");
    getTruth(truthId, userId).then((value) => {
      if (!active) return;
      if (!value) { setError("This truth isn’t available right now."); return; }
      setTruth(value);
    }).catch(() => { if (active) setError("Could not load this truth. Please try again."); });
    return () => { active = false; };
  }, [truthId, userId, getTruth, attempt]);
  if (!truth) return <ResponseLoading error={error} onBack={onBack} onRetry={() => setAttempt((value) => value + 1)} />;
  const profile = profiles[truth.challengerId];
  const recipient = userId === truth.receiverId;
  return <PlayResponseScreen key={truth.id} kind="truth" prompt={truth.question} actorName={actorName || profile?.displayName || profile?.username || "Your friend"} actorAvatar={actorAvatar || profile?.avatarUrl || truth.challenger.avatar} actorId={truth.challengerId} existingAnswer={truth.answer} readOnly={!recipient || truth.state !== "SENT"} onBack={onBack}
    onPass={async () => {
      if (!userId || !recipient) throw new Error("Only the recipient can pass this truth.");
      await refuseTruth(truth.id, userId);
    }}
    onSend={async ({ answer }) => {
      if (!userId || !recipient) throw new Error("Only the recipient can answer this truth.");
      await answerTruth(truth.id, userId, answer);
      useContentStore.getState().invalidateFeedRailCache(userId);
      void useContentStore.getState().loadTruthPosts(true);
    }} />;
}
