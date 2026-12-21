"use client";
import type { EventActivity } from "@/backend/types/circleEvents";
import type { Circle } from "@/middleware/services/circles.service";
import { EventVoiceRecorder } from "./EventVoiceRecorder";

export function EventMomentReplies({ activities, momentId, sourceId, members = [], busy = false, error = "" }: { activities: EventActivity[]; momentId: string; sourceId?: string | null; members?: Circle["members"]; busy?: boolean; error?: string }) {
  const replies = activities.filter((item) => (item.activityKind === "voice" || String(item.metadata.mediaType).startsWith("audio")) && (item.metadata.replyToId === momentId || (!!sourceId && item.metadata.replyToId === sourceId)) && typeof item.metadata.mediaUrl === "string");
  return <section className="chapter-moment-replies"><h3>Voice replies</h3>{replies.map((reply) => <article key={reply.id}><p>{members.find((member) => member.id === reply.actorId)?.name || "Circle member"}<time>{new Date(reply.occurredAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</time></p><audio controls preload="metadata" src={String(reply.metadata.mediaUrl)} aria-label="Voice reply" /></article>)}{!replies.length && <p className="chapter-empty-copy">Be the first voice in this memory.</p>}<EventVoiceRecorder disabled={busy} onRecorded={(recording) => window.dispatchEvent(new CustomEvent("dare-event-voice-recorded", { detail: { recording, replyToId: momentId } }))} />{error && <p role="alert" className="chapter-error">{error}</p>}</section>;
}
