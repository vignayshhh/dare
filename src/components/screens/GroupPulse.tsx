"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { StickmanBody } from "@/components/circles/StickmanBody";
import { circleChatService, type CircleChatMessage } from "@/middleware/services/circle-chat.service";
import { getDailyGroupActivity } from "@/lib/dailyGroupActivity";
import { groupChatPlayCards } from "@/lib/groupChatShowcase";
import "./group-pulse.css";

export type GroupActivityTarget = { kind: "daily" | "message"; id: string; circleId: string };

const previewPortraits: Record<string, string> = {
  priya: "/images/feed-avatars/priya.webp", maya: "/images/feed-avatars/maya.webp",
  riya: "/images/feed-avatars/riya.webp", kabir: "/images/feed-avatars/kabir.webp",
  dev: "/images/feed-avatars/dev.webp", arjun: "/images/feed-avatars/arjun.webp",
  isha: "/images/feed-avatars/isha.webp",
  sneha: "/images/dare-previews/sneha-reel.webp",
};
const portraitFor = (name: string) => previewPortraits[name.trim().split(/\s+/)[0]?.toLowerCase() || ""];

export function GroupPulse({ circleId, showcase, onOpen }: { circleId: string; showcase: boolean; onOpen: (target: GroupActivityTarget) => void }) {
  const [expanded, setExpanded] = useState(false);
  const [organic, setOrganic] = useState<CircleChatMessage[]>([]);
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    let live = true;
    const refresh = () => {
      setToday(new Date());
      void circleChatService.page(circleId).then(messages => {
        if (live) {
          setOrganic(messages.filter(message => !message.demo && message.interaction_kind && message.source_message_id).slice(-3).reverse());
        }
      }).catch(() => { if (live) setOrganic([]); });
    };
    refresh();
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { live = false; window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [circleId]);
  const daily = getDailyGroupActivity(circleId, today);
  const previews = showcase && !organic.length ? [
    { id: groupChatPlayCards.prediction.chatId, label: "PREDICTION MADE IN GROUP CHAT", text: groupChatPlayCards.prediction.statement, kind: "prediction", person: "Maya" },
    { id: groupChatPlayCards.deal.chatId, label: "DEAL MADE IN GROUP CHAT", text: groupChatPlayCards.deal.statement, kind: "deal", person: "Riya" },
    { id: groupChatPlayCards.dare.chatId, label: "DARE MADE IN GROUP CHAT", text: groupChatPlayCards.dare.statement, kind: "dare", person: "Sneha" },
  ] : [];
  return <section className="group-pulse" aria-label="Group Pulse">
    <h2 className="group-pulse-heading">
      <button type="button" className="group-pulse-toggle" aria-expanded={expanded} aria-controls="group-pulse-panel" onClick={() => setExpanded(value => !value)}>
        <span className="group-pulse-title">Group Pulse</span><span className="group-pulse-arrow" aria-hidden="true"><ChevronDown size={20} strokeWidth={2.2} /></span>
      </button>
    </h2>
    <div id="group-pulse-panel" className="group-pulse-panel" data-expanded={expanded} aria-hidden={!expanded} inert={!expanded}>
    <div className="group-pulse-rail" aria-label="From your group chat">
      <button className="group-pulse-card group-pulse-card--daily" data-kind={daily.kind} onClick={() => onOpen({ kind: "daily", id: daily.id, circleId })}>
        <span className="group-pulse-copy"><small>TODAY&apos;S GROUP CHALLENGE</small><strong>{daily.prompt}</strong></span>
        <span className="group-pulse-art group-pulse-art--crew" aria-hidden="true">
          <span className="group-pulse-crew-member group-pulse-crew-member--side"><StickmanBody label="Priya" avatar={showcase ? portraitFor("Priya") : undefined} color="#f4f0ec" statusId="available" compact /></span>
          <span className="group-pulse-crew-member group-pulse-crew-member--main"><StickmanBody label="Mira" avatar={showcase ? "/images/friend-circle-previews/mira.webp" : undefined} color="#f4f0ec" statusId="available" compact /></span>
          <span className="group-pulse-crew-member group-pulse-crew-member--side"><StickmanBody label="Dev" avatar={showcase ? portraitFor("Dev") : undefined} color="#f4f0ec" statusId="available" compact /></span>
        </span>
      </button>
      {organic.map(message => <button key={message.id} className="group-pulse-card" data-kind={message.interaction_kind || "message"} onClick={() => onOpen({ kind: "message", id: message.id, circleId })}>
        <span className="group-pulse-copy"><small>{message.interaction_kind?.toUpperCase()} MADE IN GROUP CHAT</small><strong>{message.body}</strong><span>Open in group chat <ArrowUpRight size={16} /></span></span>
        <span className="group-pulse-art" aria-hidden="true"><StickmanBody label={message.author_name || "Friend"} avatar={portraitFor(message.author_name || "")} color="#f4f0ec" statusId={message.interaction_kind === "dare" ? "music" : "available"} compact activityProps /></span>
      </button>)}
      {previews.map(item => <button key={item.id} className="group-pulse-card" data-kind={item.kind} onClick={() => onOpen({ kind: "message", id: item.id, circleId })}>
        <span className="group-pulse-copy"><small>{item.label}</small><strong>{item.text}</strong><span>Open in group chat <ArrowUpRight size={16} /></span></span>
        <span className="group-pulse-art" aria-hidden="true"><StickmanBody label={item.person} avatar={portraitFor(item.person)} color="#f4f0ec" statusId={item.kind === "dare" ? "music" : "available"} compact activityProps /></span>
      </button>)}
    </div>
    </div>
  </section>;
}
