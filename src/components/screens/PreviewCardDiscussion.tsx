"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Heart, MessageCircle, X } from "lucide-react";
export type PreviewCategory = "Promise" | "Prediction" | "Deal" | "Rumour" | "Custom" | "Truth";
export type PreviewComment = { id: number; author: string; avatar?: string; kind: PreviewCategory; condition: string; text: string; liked?: boolean; accepted?: boolean };
export function getPreviewPrompts(category: PreviewCategory, statement = "") {
  const contextual = statement.includes("Goa tickets") ? "If Mira books the Goa tickets," : statement.includes("cancel the Goa") ? "If Arjun cancels the Goa plan," : statement.includes("gym before 7") ? "If Arjun makes it to the gym before 7 AM," : statement.includes("secret crush") ? "If the secret crush is real," : statement.includes("Karaoke") ? "If karaoke wins," : statement.includes("Beach or mountains") ? "If the beach plan wins," : undefined;
  const condition = contextual || { Promise: "If this promise is kept,", Prediction: "If this happens,", Deal: "If this deal goes through,", Rumour: "If this rumour is true,", Custom: "If my choice wins,", Truth: "If this answer is true," }[category];
  const prompts: Record<PreviewCategory, { label: string; kind: PreviewCategory; condition: string; placeholder: string }[]> = {
    Promise: [
      { label: "If you keep it", kind: "Deal", condition, placeholder: "I'll treat you to…" },
      { label: "If you break it", kind: "Deal", condition: "If you break this promise,", placeholder: "You owe me…" },
      { label: "Count me in", kind: "Promise", condition: "To help you keep this promise,", placeholder: "I'll join you, remind you, or help with…" },
      { label: "Make it mutual", kind: "Promise", condition: "If you keep your promise, I'll keep mine:", placeholder: "Here's what I'll commit to…" },
    ],
    Prediction: [
      { label: "If this happens", kind: "Deal", condition, placeholder: "I'll buy the coffee, plan the night, or…" },
      { label: "If you're wrong", kind: "Deal", condition: "If this doesn't happen,", placeholder: "What's our friendly forfeit?" },
      { label: "My prediction", kind: "Prediction", condition: "Here's what I think will happen:", placeholder: "Make your own call and tell us why…" },
      { label: "I'm backing you", kind: "Promise", condition: "I'm backing this prediction:", placeholder: "If you're right, I promise to…" },
    ],
    Deal: [
      { label: "If you win", kind: "Deal", condition: "If you win this deal,", placeholder: "I'll add a little bonus…" },
      { label: "If you lose", kind: "Deal", condition: "If you lose this deal,", placeholder: "Here's a fun forfeit I'd add…" },
      { label: "I'm in too", kind: "Promise", condition: "Count me in on this deal:", placeholder: "Here's the part I'll take on…" },
      { label: "Counter-offer", kind: "Deal", condition: "I'll take the deal if", placeholder: "Suggest your own terms…" },
    ],
    Rumour: [
      { label: "If this is true", kind: "Deal", condition, placeholder: "I'll owe you coffee, an apology, or…" },
      { label: "If it's made up", kind: "Deal", condition: "If this rumour turns out to be false,", placeholder: "You owe us the real story and…" },
      { label: "What I've heard", kind: "Rumour", condition: "What I've heard is", placeholder: "Share your version, without outing anyone…" },
      { label: "My honest take", kind: "Truth", condition: "My honest take on this rumour:", placeholder: "Does it add up? Tell us why…" },
    ],
    Custom: [
      { label: "If you choose this", kind: "Deal", condition: "If you choose", placeholder: "Name your pick, then what you'll do: karaoke, I'll sing first…" },
      { label: "If the other wins", kind: "Promise", condition: "If the other option wins,", placeholder: "I'll give it a go, bring the snacks, or…" },
      { label: "Here's my pick", kind: "Truth", condition: "My pick is", placeholder: "Which option are you choosing, and why?" },
      { label: "Win me over", kind: "Deal", condition: "I'll switch my choice if", placeholder: "What would change your mind?" },
    ],
    Truth: [
      { label: "If that's true", kind: "Deal", condition, placeholder: "I'll share my story too, or…" },
      { label: "Same here", kind: "Truth", condition: "Honestly, same:", placeholder: "Tell us your version of this moment…" },
      { label: "My confession", kind: "Truth", condition: "Since we're being honest,", placeholder: "Share something you're comfortable admitting…" },
      { label: "I'll go next", kind: "Promise", condition: "I promise my next truth will be about", placeholder: "Give us a little teaser…" },
    ],
  };
  return prompts[category];
}
export function seedPreviewComments(category: PreviewCategory, cardId: string, statement = ""): PreviewComment[] {
  if (cardId.includes("empty")) return [];
  const responses: Record<PreviewCategory, [string, string]> = {
    Promise: ["I'll cover our first dinner.", "I'll help make the plans happen."],
    Prediction: ["I'll buy the whole crew coffee.", "I'll show up and prove you wrong."],
    Deal: ["I'll join the next challenge.", "I'll be there to cheer you on."],
    Rumour: ["I'll buy coffee for the mystery couple.", "I'll keep the names off the group chat."],
    Custom: ["I'll organise the winning plan.", "I'll come along, whichever wins."],
    Truth: ["I'll share my own chaotic habit too.", "I'll keep this between us."],
  };
  return [
    { id: 1, author: "Arjun", avatar: "/images/friend-circle-previews/arjun.webp", kind: "Deal", condition: category === "Custom" ? "If my choice wins," : getPreviewPrompts(category, statement)[0].condition, text: responses[category][0] },
    { id: 2, author: "Mira", avatar: "/images/friend-circle-previews/mira.webp", kind: "Promise", condition: category === "Rumour" ? "If they tell us who," : "Count me in:", text: responses[category][1] },
    { id: 3, author: "Rohan", avatar: "/images/friend-circle-previews/rohan.webp", kind: "Truth", condition: "My honest take:", text: "I need the full story before I pick a side." },
  ];
}
export function PreviewDialog({ title, accent, onClose, children }: { title: string; accent: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.stopPropagation(); onClose(); }
      if (event.key !== "Tab") return;
      const nodes = Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled), textarea, input, select, [tabindex="0"]') ?? []);
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus({ preventScroll: true }); };
  }, [onClose]);
  return createPortal(<div className="preview-card-dialog-scrim" onPointerDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className="preview-card-dialog" style={{ "--preview-flip-accent": accent } as React.CSSProperties}>
      <div className="preview-card-dialog-handle" /><header><h2>{title}</h2><button aria-label="Close preview panel" onClick={onClose}><X size={22} /></button></header>{children}
    </div>
  </div>, document.body);
}
export function PreviewCardDiscussion({ comments, onCompose, onChange, allowReplies = true }: {
  comments: PreviewComment[]; onCompose: (replyTo?: string) => void; onChange: (id: number, field: "liked" | "accepted") => void; allowReplies?: boolean;
}) {
  return <div className="preview-discussion">
    <div className="preview-discussion-scroll" aria-live="polite">
      {comments.length ? comments.map((comment) => <article className="preview-comment" key={comment.id}>
        <header><span className="preview-comment-avatar" aria-hidden="true">{comment.avatar ? <img src={comment.avatar} alt="" /> : comment.author[0]}</span><strong>{comment.author}</strong><span className="preview-comment-kind">{comment.kind}</span></header>
        <p><strong>{comment.condition}</strong> {comment.text}</p>
        <footer>
          {allowReplies && <button aria-label={`Reply to ${comment.author}`} onClick={() => onCompose(comment.author)}><MessageCircle size={16} /></button>}
          <button aria-label={`Like ${comment.author}'s comment`} aria-pressed={Boolean(comment.liked)} onClick={() => onChange(comment.id, "liked")}><Heart size={18} fill={comment.liked ? "currentColor" : "none"} /></button>
        </footer>
      </article>) : <div className="preview-comment-empty"><MessageCircle size={30} /><h3>Start the next chapter.</h3><p>Make a deal, back it with a promise, or call the unexpected.</p></div>}
    </div><button className="preview-card-primary" onClick={() => onCompose()}>Make a comment</button>
  </div>;
}
