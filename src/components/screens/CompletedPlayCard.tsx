"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, Crown, RotateCcw, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { StickmanBody } from "@/components/circles/StickmanBody";
import { isClipped, titleParts } from "@/components/ui/PreviewTextCardDeclaration";
import { TextDeclarationDialog } from "@/components/ui/TextDeclarationDialog";
import type { PredictionPost } from "@/stores/usePredictionStore";
import type { DealPost } from "@/stores/useDealStore";
import type { CustomPost, PromisePost, RumourPost } from "@/stores/useDramaStore";
import "./completed-play-card.css";

type Person = { id: string; name: string; avatar?: string };
type CompletedCard =
  | { type: "prediction"; prediction: PredictionPost }
  | { type: "deal"; deal: DealPost }
  | { type: "rumour"; rumour: RumourPost }
  | { type: "promise"; promise: PromisePost }
  | { type: "custom"; custom: CustomPost };

const palettes = {
  prediction: { accent: "#8be7a5", wash: "rgba(76,190,122,.24)" },
  deal: { accent: "#85d6f5", wash: "rgba(55,169,215,.24)" },
  rumour: { accent: "#ff9fac", wash: "rgba(228,90,111,.24)" },
  promise: { accent: "#d1a6ff", wash: "rgba(182,104,232,.28)" },
  custom: { accent: "#f3d783", wash: "rgba(219,169,62,.23)" },
} as const;

export function CompletedPlayCard({ item, onFlip }: { item: CompletedCard; onFlip?: () => void }) {
  const [showVoters, setShowVoters] = useState(false);
  const [showFullStatement, setShowFullStatement] = useState(false);
  const [fullStake, setFullStake] = useState<"win" | "lose" | null>(null);
  const [statementTruncated, setStatementTruncated] = useState(false);
  const statementRef = useRef<HTMLParagraphElement>(null);
  const data = item.type === "prediction" ? item.prediction : item.type === "deal" ? item.deal : item.type === "rumour" ? item.rumour : item.type === "promise" ? item.promise : item.custom;
  const author: Person = item.type === "prediction" ? item.prediction.poster : item.type === "deal" ? item.deal.creator : item.type === "rumour" ? item.rumour.poster : item.type === "promise" ? item.promise.maker : item.custom.creator;
  const statement = item.type === "prediction" ? item.prediction.text : item.type === "deal" ? item.deal.event : item.type === "rumour" ? item.rumour.statement : item.type === "promise" ? item.promise.promise : item.custom.statement;
  const statementParts = titleParts(statement);
  useLayoutEffect(() => {
    const node = statementRef.current;
    if (!node) return;
    let frame = 0;
    let active = true;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => { if (active) setStatementTruncated(isClipped(node)); });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    measure();
    void document.fonts.ready.then(measure);
    return () => { active = false; cancelAnimationFrame(frame); observer.disconnect(); };
  }, [statement]);
  const openStatementWithKeyboard = (event: KeyboardEvent<HTMLParagraphElement>) => {
    if (!statementTruncated || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    setShowFullStatement(true);
  };
  const label = item.type[0].toUpperCase() + item.type.slice(1);
  const customCounts = item.type === "custom" ? Object.values(item.custom.votes).reduce((counts, vote) => ({ ...counts, [vote]: counts[vote] + 1 }), { choiceOne: 0, choiceTwo: 0 }) : null;
  const customWinner = customCounts && customCounts.choiceOne !== customCounts.choiceTwo ? (customCounts.choiceOne > customCounts.choiceTwo ? "choiceOne" : "choiceTwo") : null;
  const result = item.type === "prediction" ? (item.prediction.verdict === "happened" ? "PREDICTION RIGHT" : "PREDICTION MISSED")
    : item.type === "deal" ? (item.deal.result === "won" ? "DEAL WON" : "DEAL LOST")
    : item.type === "rumour" ? (item.rumour.status === "confirmed" ? "RUMOUR CONFIRMED" : "RUMOUR FALSE")
    : item.type === "promise" ? (item.promise.status === "kept" ? "PROMISE KEPT" : "PROMISE BROKEN")
    : customWinner ? `${customWinner === "choiceOne" ? item.custom.choiceOneText : item.custom.choiceTwoText} WON` : "VOTING CLOSED";
  const outcome = item.type === "prediction" ? item.prediction.verdict : item.type === "deal" ? item.deal.result : item.type === "rumour" ? item.rumour.status : item.type === "promise" ? item.promise.status : undefined;
  const isFailed = item.type === "prediction" ? outcome === "didnt" : item.type === "deal" ? outcome === "lost" : item.type === "rumour" ? outcome === "false" : item.type === "promise" ? outcome === "broken" : false;
  const opposingChoice = item.type === "prediction" ? "wont"
    : item.type === "deal" ? "wont"
    : item.type === "rumour" ? "cap"
    : item.type === "promise" ? "break" : customWinner === "choiceOne" ? "choiceTwo" : customWinner === "choiceTwo" ? "choiceOne" : undefined;
  const opposing: Person[] = Object.entries(data.votes).filter(([, vote]) => vote === opposingChoice).map(([id]) => data.voters[id]).filter((person): person is Person => Boolean(person));
  const oppositeText = item.type === "promise" ? (isFailed ? "saw the break coming" : "thought they would break")
    : item.type === "prediction" ? (isFailed ? "called that it wouldn't happen" : "thought it wouldn't happen")
    : item.type === "deal" ? (isFailed ? "saw the deal falling through" : "thought the deal would be lost")
    : item.type === "rumour" ? (isFailed ? "called cap before the reveal" : "thought it was false")
    : `picked ${customWinner === "choiceOne" ? item.custom.choiceTwoText : item.type === "custom" ? item.custom.choiceOneText : "the other side"}`;
  const socialHeading = isFailed ? "THEY CALLED IT" : item.type === "custom" ? "FRIENDS ON THE OTHER SIDE" : "FRIENDS WHO DOUBTED";
  const resolvedDate = item.type === "prediction" ? item.prediction.resolvedAt : item.type === "deal" ? item.deal.resolvedAt : item.type === "custom" ? item.custom.closedAt : undefined;
  const date = resolvedDate || (item.type === "promise" ? item.promise.dueAt : item.type === "rumour" ? item.rumour.deadline : data.createdAt);
  const dateLabel = Number.isFinite(Date.parse(date)) ? new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short" }) : "";
  const originalDateLabel = Number.isFinite(Date.parse(data.createdAt)) ? new Date(data.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", ...(new Date(data.createdAt).getFullYear() !== new Date().getFullYear() ? { year: "numeric" as const } : {}) }) : "";
  const names = opposing.length ? opposing.slice(0, 2).map((person) => person.name.split(/\s+/)[0]).join(" + ") : isFailed ? "No one called it" : "Nobody picked the other side";
  const palette = palettes[item.type];
  const basedOnSource = Boolean(data.sourceRef);
  const sourceLabel = data.sourceRef?.kind === "story" ? "based on a story" : data.sourceRef?.kind === "message" ? "based on group chat" : "based on a post";
  const style = { "--completed-accent": palette.accent, "--completed-wash": palette.wash } as CSSProperties;

  return <article className="completed-play-card" data-text-card-kind={item.type} style={style}>
    <header className="completed-play-card__header">
      <Avatar src={author.avatar || ""} alt={author.name} size={54} fallbackText={author.name.charAt(0)} userId={author.id} disableRealtime />
      <div className="completed-play-card__byline"><strong>{author.name}</strong><span className="completed-play-card__action">made a <b>{label}</b>{basedOnSource && <> <small>{sourceLabel}</small></>}</span>{originalDateLabel && <time className="completed-play-card__original-date" dateTime={data.createdAt}>Originally made on <b>{originalDateLabel}</b></time>}</div>
      {onFlip && <button type="button" className="completed-play-card__flip" onClick={onFlip} aria-label="Flip to original post and comments"><RotateCcw size={22} /></button>}
    </header>
    <div className="completed-play-card__declaration">
      <p ref={statementRef} className="completed-play-card__statement" data-truncated={statementTruncated} role={statementTruncated ? "button" : undefined} tabIndex={statementTruncated ? 0 : -1} aria-label={statementTruncated ? "Show full statement" : undefined} onClick={() => { if (statementTruncated) setShowFullStatement(true); }} onKeyDown={openStatementWithKeyboard}>{statementParts.setup}<span>{statementParts.body}</span><span className="completed-play-card__statement-accent">{statementParts.accent}</span></p>
    </div>
    {item.type === "deal" && <div className="completed-play-card__stakes" aria-label="Deal outcomes">
      <button type="button" className="completed-play-card__stake-row" onClick={() => setFullStake("win")} aria-label={`If I win: ${item.deal.winOutcome}`}><b>IF I WIN</b><span>{item.deal.winOutcome}</span></button>
      <button type="button" className="completed-play-card__stake-row completed-play-card__stake-row--lose" onClick={() => setFullStake("lose")} aria-label={`If I lose: ${item.deal.loseOutcome}`}><b>IF I LOSE</b><span>{item.deal.loseOutcome}</span></button>
    </div>}
    <div className="completed-play-card__statement-gap" aria-hidden="true" />
    <div className="completed-play-card__result" aria-label={result}>
      <div className="completed-play-card__figure" aria-hidden="true">
        <Crown className="completed-play-card__crown" size={31} strokeWidth={2.6} fill="#f6d27d" />
        <StickmanBody label={author.name} avatar={author.avatar} color={palette.accent} statusId="available" compact animate={false} />
      </div>
      <div className="completed-play-card__light" />
      <h2>{result}</h2><p>Resolved {dateLabel}</p>
    </div>
    <div className="completed-play-card__opposition">
      <div className="completed-play-card__avatars" aria-hidden="true">{opposing.slice(0, 2).map((person) => <span key={person.id}><Avatar src={person.avatar || ""} alt="" size={52} fallbackText={person.name.charAt(0)} userId={person.id} disableRealtime /></span>)}{opposing.length > 2 && <em>+{opposing.length - 2}</em>}</div>
      <div className="completed-play-card__opposition-copy"><span>{socialHeading}</span><strong>{names}</strong>{opposing.length > 0 && <i>{oppositeText}</i>}</div>
      {opposing.length > 0 && <button type="button" onClick={() => setShowVoters(true)} className="completed-play-card__see">See who <ChevronRight size={16} /></button>}
    </div>
    {showVoters && createPortal(<div className="completed-play-card__sheet-backdrop" onClick={() => setShowVoters(false)}><div className="completed-play-card__sheet" role="dialog" aria-modal="true" aria-label={socialHeading} onClick={(event) => event.stopPropagation()}><div className="completed-play-card__sheet-head"><strong>{socialHeading}</strong><button type="button" onClick={() => setShowVoters(false)} aria-label="Close"><X size={20} /></button></div><p>{oppositeText}</p>{opposing.map((person) => <div className="completed-play-card__voter" key={person.id}><Avatar src={person.avatar || ""} alt={person.name} size={38} fallbackText={person.name.charAt(0)} userId={person.id} disableRealtime /><span>{person.name}</span></div>)}</div></div>, document.body)}
    {showFullStatement && <TextDeclarationDialog title="Full statement" text={statement} onClose={() => setShowFullStatement(false)} />}
    {item.type === "deal" && fullStake && <TextDeclarationDialog title={fullStake === "win" ? "If I win" : "If I lose"} text={fullStake === "win" ? item.deal.winOutcome : item.deal.loseOutcome} onClose={() => setFullStake(null)} />}
  </article>;
}
