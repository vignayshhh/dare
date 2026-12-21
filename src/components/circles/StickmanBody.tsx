"use client";
import { useState } from "react";
import type { StickmanStatusId } from "@/services/stickmanStatusService";
import "./stickman.css";
import { STICKMAN_ACTIVITY_SCENES } from "./stickmanActivityScenes";
import "./stickman-activities.css";

type StickmanHeadProps = { label: string; avatar?: string; color: string; compact?: boolean };

export function StickmanHead({ label, avatar, color, compact = false }: StickmanHeadProps) {
  const [failedAvatarSrc, setFailedAvatarSrc] = useState<string | null>(null);
  const avatarSrc = typeof avatar === "string" ? avatar.trim() : "";

  return (
    <div
      className="chat-stickman-head flex items-center justify-center overflow-hidden rounded-full border-2 bg-[#101611] font-black text-white"
      style={{ borderColor: color }}
    >
      {avatarSrc && avatarSrc !== failedAvatarSrc ? (
        <img src={avatarSrc} alt="" className="h-full w-full object-cover" onError={() => setFailedAvatarSrc(avatarSrc)} />
      ) : compact ? (
        <span className="chat-stickman-face" />
      ) : (
        label.slice(0, 2).toUpperCase()
      )}
    </div>
  );
}

export function StickmanBody({
  label,
  avatar,
  statusId,
  color,
  compact = false,
  animate = true,
  activityProps = false,
}: StickmanHeadProps & {
  statusId: StickmanStatusId;
  animate?: boolean;
  activityProps?: boolean;
}) {
  const scene = STICKMAN_ACTIVITY_SCENES[statusId] ?? STICKMAN_ACTIVITY_SCENES.available;

  return (
    <div
      className={`chat-stickman-motion ${activityProps ? "activity-stickman" : ""} relative flex flex-col items-center ${compact ? "is-compact" : ""}`}
      data-status={statusId}
      data-animated={animate}
      aria-hidden="true"
    >
      <StickmanHead label={label} avatar={avatar} color={color} compact={compact} />
      <div className="chat-stickman-body relative mt-[-1px]">
        <span className="chat-stickman-spine absolute left-1/2 top-0 -translate-x-1/2 rounded-full bg-white/80" />
        <span className="chat-presence-arm chat-presence-arm-left absolute origin-right rounded-full bg-white/75">
          {activityProps && scene.left && <ActivityProp path={scene.left} side="left" />}
        </span>
        <span className="chat-presence-arm chat-presence-arm-right absolute origin-left rounded-full bg-white/75">
          {activityProps && scene.right && <ActivityProp path={scene.right} side="right" />}
        </span>
        <span className="chat-presence-leg chat-presence-leg-left absolute origin-left rounded-full bg-white/75" />
        <span className="chat-presence-leg chat-presence-leg-right absolute origin-right rounded-full bg-white/75" />
      </div>
      {activityProps && scene.head && (
        <svg className="activity-headphones" viewBox="0 0 56 56" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={scene.head} />
        </svg>
      )}
      {activityProps && scene.cue && (
        <svg className="activity-head-cue" viewBox="0 0 20 30" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {scene.cue.split(/ (?=M)/).filter(Boolean).map((cue, index) => (
            <path key={index} d={cue} style={{ animationDelay: `${index * -0.7}s` }} />
          ))}
        </svg>
      )}
    </div>
  );
}

/** The prop is a child of the original arm: its grip follows the hand exactly. */
function ActivityProp({ path, side }: { path: string; side: 'left' | 'right' }) {
  return <svg className={`activity-hand-prop activity-hand-prop--${side}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>;
}
