"use client";

import { useState } from "react";
import { ArrowUpRight, MessageCircle, Send } from "lucide-react";
import { TextCardHeading } from "../ui/TextCardHeading";
import "./preview-text-card-flip.css";

export type PreviewCategory = "Promise" | "Prediction" | "Deal" | "Rumour" | "Custom" | "Truth";

type Idea = { kind: PreviewCategory; text: string };

const followUps: Record<PreviewCategory, Idea[]> = {
  Promise: [
    { kind: "Promise", text: "I will help them keep it by…" },
    { kind: "Prediction", text: "Will they keep this promise?" },
    { kind: "Deal", text: "If they keep it, I will…" },
    { kind: "Rumour", text: "I heard they already started…" },
    { kind: "Truth", text: "What would make this promise matter?" },
    { kind: "Custom", text: "What should count as keeping it?" },
  ],
  Prediction: [
    { kind: "Prediction", text: "My call is the opposite because…" },
    { kind: "Deal", text: "If this happens, I will…" },
    { kind: "Rumour", text: "I heard a different version…" },
    { kind: "Truth", text: "What makes you so sure?" },
    { kind: "Promise", text: "I promise to show up if it happens." },
    { kind: "Custom", text: "What is the most likely outcome?" },
  ],
  Deal: [
    { kind: "Deal", text: "I want in on this deal if…" },
    { kind: "Prediction", text: "Will they actually follow through?" },
    { kind: "Promise", text: "I promise to hold up my side." },
    { kind: "Truth", text: "What is really at stake?" },
    { kind: "Rumour", text: "I heard the terms changed…" },
    { kind: "Custom", text: "Which outcome is fairer?" },
  ],
  Rumour: [
    { kind: "Rumour", text: "I heard another version…" },
    { kind: "Truth", text: "Here is what really happened…" },
    { kind: "Prediction", text: "Will this turn out to be true?" },
    { kind: "Deal", text: "If this is true, I will…" },
    { kind: "Promise", text: "I promise to check before sharing." },
    { kind: "Custom", text: "Which version sounds most likely?" },
  ],
  Custom: [
    { kind: "Custom", text: "I would add another choice…" },
    { kind: "Prediction", text: "Which choice will win?" },
    { kind: "Deal", text: "If my choice wins, I will…" },
    { kind: "Truth", text: "Why did you pick that one?" },
    { kind: "Promise", text: "I promise to go with the winner." },
    { kind: "Rumour", text: "I heard the group already decided…" },
  ],
  Truth: [
    { kind: "Truth", text: "I need to admit something too…" },
    { kind: "Rumour", text: "I heard another side of this…" },
    { kind: "Prediction", text: "Will they admit the whole story?" },
    { kind: "Deal", text: "If that is true, I will…" },
    { kind: "Promise", text: "I promise to keep this between us." },
    { kind: "Custom", text: "What would you have done?" },
  ],
};

export function PreviewCardConversation({ author, category, accent, statement, onReturn }: {
  author: { id: string; name: string; avatar?: string; username?: string };
  category: PreviewCategory;
  accent: string;
  statement: string;
  onReturn: () => void;
}) {
  const [draft, setDraft] = useState("");
  const [comments, setComments] = useState<{ id: number; text: string }[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<Idea | null>(null);
  const submit = () => {
    const text = draft.trim();
    if (!text) return;
    setComments((current) => [...current, { id: Date.now(), text: selectedIdea ? `${selectedIdea.kind} · ${text}` : text }]);
    setDraft("");
    setSelectedIdea(null);
  };

  return <div className="preview-conversation" style={{ "--preview-flip-accent": accent } as React.CSSProperties}>
    <TextCardHeading author={author} category={category} action={category === "Truth" ? "asked a" : category === "Rumour" ? "heard a" : "made a"} accent={accent} createdAt=""
      optionsMenu={<button type="button" className="preview-text-card-flip-return" aria-label="Back to voting side" onClick={onReturn}>↩</button>} />
    <div className="preview-conversation-scroll">
      <div className="preview-conversation-original">
        <span aria-hidden="true">“</span>
        <p>{statement}</p>
      </div>
      <div className="preview-conversation-title">
        <h3>Keep the story going</h3>
        <span><MessageCircle size={18} /> {comments.length}</span>
      </div>
      <div className="preview-conversation-ideas" aria-label="Follow-up comment ideas">
        {followUps[category].map((idea) => <button type="button" key={idea.kind} onClick={() => { setSelectedIdea(idea); setDraft(idea.text.endsWith("…") ? idea.text.slice(0, -1) : idea.text); }}>
          <span><strong>{idea.kind}</strong> · {idea.text}</span><ArrowUpRight size={19} aria-hidden="true" />
        </button>)}
      </div>
      <div className="preview-conversation-comments" aria-live="polite">
        {comments.length ? comments.map((comment) => <p key={comment.id}>{comment.text}</p>) : <p className="preview-conversation-empty">No comments yet. Start the conversation.</p>}
      </div>
    </div>
    <form className="preview-conversation-composer" onSubmit={(event) => { event.preventDefault(); submit(); }}>
      <input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label="Add a comment" placeholder="Add a comment…" maxLength={220} />
      <button type="submit" disabled={!draft.trim()} aria-label="Post comment"><Send size={19} /></button>
    </form>
  </div>;
}
