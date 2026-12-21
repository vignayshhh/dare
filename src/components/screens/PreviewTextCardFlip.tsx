"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowUpRight, RotateCcw } from "lucide-react";
import { getPreviewCardSource } from "@/lib/cardSourcePreviews";
import { openCardSource, type CardSourcePreview, type CardSourceRef } from "@/lib/cardSource";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { circleChatService } from "@/middleware/services/circle-chat.service";
import { PreviewCardDiscussion, PreviewDialog, getPreviewPrompts, seedPreviewComments, type PreviewCategory, type PreviewComment } from "./PreviewCardDiscussion";
import "./preview-text-card-flip.css";

type PreviewTextCardFlipProps = {
  front: ReactNode | ((flip: () => void) => ReactNode);
  showFlipTrigger?: boolean;
  author: { id: string; name: string; avatar?: string; username?: string };
  category: PreviewCategory;
  accent: string;
  photoUrl?: string;
  statement: string;
  cardId: string;
  sourceKind?: "post" | "story";
  sourceCaption?: string;
  sourceRef?: CardSourceRef;
  createdAt?: string;
  comments?: Array<{ id: string | number; text: string; author: { name: string; avatar?: string }; kind?: PreviewCategory; condition?: string }>;
  onPostComment?: (text: string) => void | Promise<void>;
  voters?: Array<{ id: string; name: string; avatar?: string }>;
  votes?: Record<string, string>;
  voteValues?: [string, string];
  voteLabelsOverride?: [string, string];
  sourceTable?: "drama_posts" | "truths";
};

export function PreviewTextCardFlip({ front, showFlipTrigger = true, author, category, accent, photoUrl, statement, cardId, sourceKind, sourceCaption, sourceRef, createdAt, comments: publishedComments, onPostComment, voters = [], votes = {}, voteValues, voteLabelsOverride, sourceTable = "drama_posts" }: PreviewTextCardFlipProps) {
  const previewSource = getPreviewCardSource(cardId);
  const isPreview = cardId.includes("preview");
  const [publishedSource, setPublishedSource] = useState<CardSourcePreview | null>(null);
  const source = previewSource || publishedSource || undefined;
  const hasSource = Boolean(source || sourceRef || sourceKind || sourceCaption);
  const [tab, setTab] = useState("comments");
  const [panel, setPanel] = useState<"votes" | "source" | "compose" | null>(null);
  const [voteTab, setVoteTab] = useState(0);
  const mapPublishedComments = useCallback((): PreviewComment[] => {
    const categoryPrompts = getPreviewPrompts(category, statement);
    return (publishedComments || []).map((comment, index) => {
      const matchedPrompt = categoryPrompts.find((item) => comment.text.startsWith(item.condition));
      return {
        id: typeof comment.id === "number" ? comment.id : index + 1,
        author: comment.author.name,
        avatar: comment.author.avatar,
        kind: comment.kind || matchedPrompt?.kind || category,
        condition: comment.condition || matchedPrompt?.condition || categoryPrompts[0].condition,
        text: matchedPrompt ? comment.text.slice(matchedPrompt.condition.length).trim() : comment.text,
      };
    });
  }, [category, publishedComments, statement]);
  const [comments, setComments] = useState<PreviewComment[]>(() => isPreview ? seedPreviewComments(category, cardId, statement) : mapPublishedComments());
  const publishedCommentSignature = JSON.stringify((publishedComments || []).map((comment) => [comment.id, comment.text]));
  const publishedCommentSignatureRef = useRef(publishedCommentSignature);
  useEffect(() => {
    if (isPreview || publishedCommentSignatureRef.current === publishedCommentSignature) return;
    publishedCommentSignatureRef.current = publishedCommentSignature;
    queueMicrotask(() => setComments(mapPublishedComments()));
  }, [isPreview, mapPublishedComments, publishedCommentSignature]);
  useEffect(() => {
    if (isPreview || !sourceRef) return;
    let active = true;
    void (async () => {
      const { data, error } = await getSupabaseBrowserClient().rpc("get_card_source_preview", { p_table: sourceTable, p_id: cardId });
      if (error || !data || !active) return;
      const next = data as unknown as CardSourcePreview;
      if (next.imagePath) next.thumbnail = await circleChatService.imageUrl(next.imagePath).catch(() => undefined);
      if (active) setPublishedSource(next);
    })();
    return () => { active = false; };
  }, [cardId, isPreview, sourceRef, sourceTable]);
  const [promptIndex, setPromptIndex] = useState(0);
  const [commentKind, setCommentKind] = useState<PreviewCategory>("Deal");
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState("");
  const [replyTo, setReplyTo] = useState("");
  const [returnToVotes, setReturnToVotes] = useState(false);
  const prompts = getPreviewPrompts(category, statement);
  const prompt = prompts[promptIndex];
  const voteLabels = voteLabelsOverride || { Promise: ["Will keep", "Will break"], Prediction: ["Happens", "Won't happen"], Deal: ["Will happen", "Won't happen"], Rumour: ["Believe it", "Call cap"], Custom: ["First choice", "Second choice"], Truth: ["Truth", "Lie"] }[category];
  const closePanel = useCallback(() => setPanel(null), []);
  const compose = (name?: string) => { setReturnToVotes(panel === "votes"); setReplyTo(name || ""); setPanel("compose"); };
  const changeComment = (id: number, field: "liked" | "accepted") => setComments((items) => items.map((item) => item.id === id ? { ...item, [field]: !item[field] } : item));
  const discussion = <PreviewCardDiscussion comments={comments} onCompose={compose} onChange={changeComment} allowReplies={false} />;
  const context = <div className="preview-back-context"><strong>{author.name.replace(/\s*·\s*preview/i, "")}'s {category.toLowerCase()}</strong><p>{statement}</p></div>;
  const sourceTime = source?.createdAt || createdAt ? new Date(source?.createdAt || createdAt!).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "Recently";
  const media = source?.thumbnail || (hasSource ? photoUrl : undefined);
  const resolvedSourceKind = source?.kind || sourceRef?.kind || sourceKind || "post";
  const sourceLabel = resolvedSourceKind === "message" ? "group chat message" : resolvedSourceKind;
  const sourceContent = <div className="preview-source-content"><div className="preview-source-byline"><strong>{source?.author || author.name}</strong><span>{sourceTime} · {source?.kind === "message" ? "Group chat · original message" : `Original ${sourceLabel}`}</span></div>
    {media && <img src={media} alt={`Original ${sourceLabel} preview`} draggable={false} />}
    <blockquote>{source?.body || sourceCaption || statement}</blockquote>
  </div>;
  const [rotation, setRotation] = useState(0);
  const rotationRef = useRef(0);
  const innerRef = useRef<HTMLDivElement>(null);
  const gestureRef = useRef<{ x: number; y: number; started: number; horizontal: boolean } | null>(null);
  const frameRef = useRef<number | null>(null);
  const teaserRef = useRef<Animation | null>(null);
  const hasTeasedRef = useRef(false);
  const suppressClickUntilRef = useRef(0);
  const isBack = Math.abs(Math.round(rotation / 180) % 2) === 1;
  useEffect(() => () => { if (frameRef.current !== null) cancelAnimationFrame(frameRef.current); teaserRef.current?.cancel(); }, []);

  useEffect(() => {
    const card = innerRef.current?.parentElement;
    if (!card || hasTeasedRef.current) return;
    let visibleSince = 0;
    const timer = window.setInterval(() => {
      if (hasTeasedRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = card.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const topElement = document.elementFromPoint(x, y);
      const visible = rect.width > 0 && rect.height > 0 && x > 0 && x < innerWidth && y > 0 && y < innerHeight && Boolean(topElement && card.contains(topElement));
      if (!visible || rotationRef.current !== 0 || gestureRef.current) { visibleSince = 0; return; }
      if (!visibleSince) visibleSince = performance.now();
      if (performance.now() - visibleSince < 2800) return;
      hasTeasedRef.current = true;
      teaserRef.current = innerRef.current?.animate([
        { transform: "rotateY(0deg)", offset: 0 },
        { transform: "rotateY(-24deg)", offset: .48 },
        { transform: "rotateY(0deg)", offset: 1 },
      ], { duration: 1200, easing: "cubic-bezier(.22,.8,.25,1)" }) || null;
      window.clearInterval(timer);
    }, 150);
    return () => window.clearInterval(timer);
  }, []);

  const finish = (nextRotation: number) => {
    const inner = innerRef.current;
    if (!inner) return;
    teaserRef.current?.cancel();
    inner.style.transition = "";
    inner.style.transform = `rotateY(${nextRotation}deg)`;
    rotationRef.current = nextRotation;
    setRotation(nextRotation);
  };

  const cancelFrame = () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    teaserRef.current?.cancel();
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, [role='dialog']")) return;
    gestureRef.current = { x: event.clientX, y: event.clientY, started: performance.now(), horizontal: false };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    const inner = innerRef.current;
    if (!gesture || !inner) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.horizontal) {
      if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) {
        gestureRef.current = null;
        return;
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      gesture.horizontal = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      inner.style.transition = "none";
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelFrame();
    const angle = rotationRef.current + Math.max(-155, Math.min(155, dx * 0.82));
    frameRef.current = requestAnimationFrame(() => {
      inner.style.transform = `rotateY(${angle}deg)`;
      frameRef.current = null;
    });
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const gesture = gestureRef.current;
    gestureRef.current = null;
    cancelFrame();
    if (!gesture?.horizontal) return;
    const dx = event.clientX - gesture.x;
    const elapsed = Math.max(1, performance.now() - gesture.started);
    const committed = Math.abs(dx) >= 58 || (Math.abs(dx) >= 30 && Math.abs(dx / elapsed) > 0.55);
    suppressClickUntilRef.current = Date.now() + 350;
    finish(committed ? rotationRef.current + Math.sign(dx) * 180 : rotationRef.current);
  };

  const onPointerCancel = () => {
    gestureRef.current = null;
    cancelFrame();
    finish(rotationRef.current);
  };

  const submitComment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft.trim() || posting) return;
    const text = draft.trim();
    const condition = replyTo ? `Replying to ${replyTo}:` : prompt.condition;
    setPosting(true);
    setPostError("");
    try {
      await onPostComment?.(`${condition} ${text}`);
      setComments((items) => [{ id: Date.now(), author: "You", kind: commentKind, condition, text }, ...items]);
      setDraft("");
      setTab("comments");
      setVoteTab(2);
      setPanel(returnToVotes ? "votes" : null);
    } catch {
      setPostError("We couldn't post that comment. Try again.");
    } finally {
      setPosting(false);
    }
  };

  return (
    <div
      className="preview-text-card-flip h-full w-full"
      style={{ "--card-ambient-accent": accent } as React.CSSProperties}
      data-preview-card-id={isPreview ? cardId : undefined}
      data-text-card-id={cardId}
      data-side={isBack ? "back" : "text"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onClickCapture={(event) => {
        if (Date.now() <= suppressClickUntilRef.current) {
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        const target = event.target as HTMLElement;
        const voteControls = target.closest<HTMLElement>('.text-card-votes');
        if (voteControls?.dataset.suppressNextClick === "true") {
          voteControls.dataset.suppressNextClick = "false";
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        if (!isBack && hasSource && target.closest(".text-card-subtitle")) {
          event.preventDefault();
          event.stopPropagation();
          setTab("source");
          finish(rotationRef.current + 180);
          return;
        }
        if (isBack && !target.closest("button, a, input, textarea, select, [role='dialog']")) {
          finish(rotationRef.current + 180);
          return;
        }
        if (!isBack && target.closest('.text-card-vote-selected[data-current="true"]')) {
          event.stopPropagation(); event.preventDefault(); setVoteTab(0); setPanel("votes");
        }
      }}
    >
      <div ref={innerRef} className="preview-text-card-flip-inner" style={{ transform: `rotateY(${rotation}deg)` }}>
        <div className="preview-text-card-flip-front" aria-hidden={isBack} inert={isBack}>
          {typeof front === "function" ? front(() => finish(rotationRef.current + 180)) : front}
          {showFlipTrigger && <button type="button" className="preview-card-flip-trigger" style={{ color: accent }} aria-label={`Flip ${category.toLowerCase()} card`} onClick={() => finish(rotationRef.current + 180)}><RotateCcw size={18} /></button>}
        </div>
        <article className="preview-text-card-flip-back" aria-hidden={!isBack} inert={!isBack} style={{ "--preview-flip-accent": accent } as React.CSSProperties}>
          {tab === "source" && context}
          <div className="preview-back-tabs" role="tablist" aria-label="Card back">
            <button role="tab" aria-selected={tab === "comments"} onClick={() => setTab("comments")}>Comments <span>{comments.length}</span></button>
            {hasSource && <button role="tab" aria-selected={tab === "source"} onClick={() => setTab("source")}>{resolvedSourceKind === "message" ? "Group chat" : "Original post"}</button>}
          </div>
          {tab === "source" ? <div className="preview-source-scroll"><button className="preview-source-link" onClick={(event) => { event.currentTarget.parentElement?.scrollTo({ top: 0 }); if (sourceRef && (!isPreview || sourceRef.id.startsWith('demo-chat-'))) openCardSource(sourceRef); else setPanel("source"); }}>{sourceContent}<span className="preview-source-open">Open original {sourceLabel}<ArrowUpRight size={22} /></span></button></div> : <PreviewCardDiscussion comments={comments} onCompose={compose} onChange={changeComment} allowReplies={false} />}
        </article>
      </div>
      {panel && <PreviewDialog title={panel === "compose" ? "Make a comment" : panel === "source" ? `Original ${source?.kind || sourceKind || "post"} · preview` : `${author.name.replace(/\s*·\s*preview/i, "")}'s ${category.toLowerCase()}`} accent={accent} onClose={closePanel}>
        {panel === "source" ? <div className="preview-source-scroll">{sourceContent}<p className="preview-source-note">Preview source · In a published card, this opens the original at this date and time.</p></div> : <>{context}
          {panel === "votes" ? <><div className="preview-back-tabs preview-vote-tabs" role="tablist" aria-label="Preview votes and comments">{[...voteLabels, `Comments ${comments.length}`].map((label, index) => <button key={index} role="tab" aria-selected={voteTab === index} onClick={() => setVoteTab(index)}>{label}</button>)}</div>
            {voteTab === 2 ? discussion : <div className="preview-voter-list"><p>{isPreview ? "Preview votes" : "Votes"} · {voteLabels[voteTab]}</p>{(() => { const names = isPreview ? (voteTab === 0 ? ["Arjun", "Anya"] : ["Rohan", "Isha"]) : voters.filter((voter) => votes[voter.id] === voteValues?.[voteTab]).map((voter) => voter.name); return names.length ? names.map((name) => <div key={name}><span className="preview-comment-avatar">{name[0]}</span><strong>{name}</strong><span>{voteLabels[voteTab]}</span></div>) : <div className="preview-voter-empty">Nobody picked this side yet.</div>; })()}<button className="preview-card-primary" onClick={() => setVoteTab(2)}>Join the comments</button></div>}</>
          : <form className="preview-comment-form" onSubmit={submitComment}>
            <p className="preview-composer-help">Pick a starting point for this {category.toLowerCase()}.</p>
            <div className="preview-prompt-grid">{prompts.map((item, index) => <button key={item.label} type="button" aria-pressed={promptIndex === index} onClick={() => { setPromptIndex(index); setCommentKind(item.kind); }}>{item.label}<small>{item.kind}</small></button>)}</div>
            <div className="preview-comment-type"><span>Comment type</span><select aria-label="Comment type" value={commentKind} onChange={(event) => setCommentKind(event.target.value as PreviewCategory)}>{["Deal", "Promise", "Prediction", "Truth", "Rumour", "Custom"].map((kind) => <option key={kind}>{kind}</option>)}</select></div>
            <label htmlFor={`preview-draft-${cardId}`}>{replyTo ? `Reply to ${replyTo}` : prompt.condition}</label>
            <textarea id={`preview-draft-${cardId}`} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={prompt.placeholder} maxLength={280} rows={4} />
            <span className="preview-draft-count">{draft.length}/280 · {commentKind} comment</span>
            {postError && <p className="preview-comment-error" role="alert">{postError}</p>}
            <button type="submit" className="preview-card-primary" disabled={!draft.trim() || posting}>{posting ? "Posting…" : "Post comment"}</button>
          </form>}
        </>}
      </PreviewDialog>}
    </div>
  );
}
