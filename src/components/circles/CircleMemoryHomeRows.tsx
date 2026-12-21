"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronRight, MessageCircle, Smile } from "lucide-react";
import { CircleSceneReel } from "./CircleSceneReel";
import { circleChatService } from "@/middleware/services/circle-chat.service";
import type { CircleMemoryAlbum } from "@/middleware/services/circle-memories.service";
import type { ConversationMemory } from "@/middleware/services/circle-conversation-memories.service";
import "./circle-memory-home-rows.css";

type Member = { id: string; name: string; avatarUrl?: string };
type Card = {
  id: string; title: string; subtitle: string; quote: string; sender: string;
  count: string; date: string; authorId?: string | null; sample?: boolean;
  mediaUrl?: string | null; imagePath?: string | null;
};

function shortDate(value: string | null) {
  if (!value) return "Saved from chat";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function MemoryPreviewCard({ card, kind, members, onClick }: { card: Card; kind: "collection" | "joke"; members: Member[]; onClick: () => void }) {
  const member = members.find(item => item.id === card.authorId);
  const [chatImage, setChatImage] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  useEffect(() => setAvatarFailed(false), [member?.avatarUrl]);
  useEffect(() => {
    if (!card.imagePath || card.mediaUrl) return;
    let alive = true;
    void circleChatService.imageUrl(card.imagePath).then(url => { if (alive) setChatImage(url); }).catch(() => { if (alive) setChatImage(null); });
    return () => { alive = false; };
  }, [card.imagePath, card.mediaUrl]);
  const decorativeCover = kind === "joke"
    ? "/images/friend-circle-previews/happening-game-night.webp"
    : "/images/friend-circle-previews/memory-afterhours-v2.webp";
  const preferredCover = card.mediaUrl || chatImage || member?.avatarUrl || null;
  useEffect(() => setCoverFailed(false), [preferredCover]);
  const usesDecorativeCover = !preferredCover || coverFailed;
  const cover = usesDecorativeCover ? decorativeCover : preferredCover;
  return <button type="button" className={`circle-memory-home-card circle-v2-medium-card is-${kind}`} onClick={onClick} aria-label={`${card.title}${card.sample ? " sample" : ""}`}>
    <span className={`circle-memory-home-media${usesDecorativeCover ? " is-decorative" : ""}${!usesDecorativeCover && !card.mediaUrl && !chatImage ? " is-avatar" : ""}`} aria-hidden="true"><img src={cover} alt="" loading="lazy" onError={() => { setCoverFailed(true); if (preferredCover === member?.avatarUrl) setAvatarFailed(true); }} /></span>
    <span className="circle-memory-home-shade" aria-hidden="true" />
    <span className="circle-memory-home-card-top"><span>{kind === "joke" ? <Smile size={15} /> : <MessageCircle size={15} />}{kind === "joke" ? "INSIDE JOKE" : "MESSAGE COLLECTION"}</span>{card.sample ? <em>SAMPLE</em> : <ArrowUpRight size={16} />}</span>
    <span className="circle-memory-home-content"><strong className="circle-memory-home-card-title">{card.title}</strong><span className="circle-memory-home-card-subtitle">{card.subtitle}</span>
      <span className="circle-memory-home-quote"><span className="circle-memory-home-speaker">{member?.avatarUrl && !avatarFailed && <img src={member.avatarUrl} alt="" onError={() => setAvatarFailed(true)} />}<b>{card.sender}</b><span aria-hidden="true">/ FROM THE CHAT</span></span><span className="circle-memory-home-quote-line">“{card.quote}”</span></span>
      <span className="circle-memory-home-card-foot"><span>{card.count}</span><span>{card.date}</span></span>
    </span>
  </button>;
}

const sampleCollections: Card[] = [
  { id: "movie-argument", title: "The Great Movie Argument", subtitle: "The debate that lasted three days", quote: "I have a 17-slide presentation.", sender: "Aman", count: "18 messages", date: "From the group chat", mediaUrl: "/images/friend-circle-previews/happening-game-night.webp", sample: true },
  { id: "college-chaos", title: "College Chaos", subtitle: "The conversations we still quote", quote: "Nobody tell the dean about the mango.", sender: "Maya", count: "12 messages", date: "From the group chat", mediaUrl: "/images/friend-circle-previews/memory-rooftop-v2.webp", sample: true },
];
const sampleJokes: Card[] = [
  { id: "bro-has-plan", title: "Bro Has a Plan", subtitle: "He absolutely did not have a plan.", quote: "Trust me, I've thought this through.", sender: "Aman", count: "5 messages", date: "The group lore", mediaUrl: "/images/friend-circle-previews/collection-dares-pair.webp", sample: true },
  { id: "mango-theory", title: "The Mango Theory", subtitle: "It started at 2 AM and never ended.", quote: "Okay but hear me out…", sender: "Maya", count: "8 messages", date: "The group lore", mediaUrl: "/images/friend-circle-previews/memory-afterhours-v2.webp", sample: true },
];

function heading(title: string, eyebrow: string, onView: () => void) {
  return <div className="circle-memory-home-heading"><div><small>{eyebrow}</small><h2>{title}</h2></div><button type="button" onClick={onView}>See all <ChevronRight size={16} /></button></div>;
}

export function CircleMemoryHomeRows({ albums, conversations, jokes, members, showSamples, onViewCollections, onViewJokes, onOpenCollection, onOpenJoke }: {
  albums: CircleMemoryAlbum[]; conversations: ConversationMemory[]; jokes: ConversationMemory[]; members: Member[]; showSamples: boolean;
  onViewCollections: () => void; onViewJokes: () => void;
  onOpenCollection: (memory: ConversationMemory) => void; onOpenJoke: (memory: ConversationMemory) => void;
}) {
  const collectionCards = conversations.map(memory => {
    const album = albums.find(item => item.id === memory.albumId);
    const preview = memory.preview.find(item => item.available) || memory.preview[0];
    return { memory, card: {
      id: memory.id, title: album?.title || memory.title, subtitle: memory.title,
      quote: preview?.available ? preview.body || (preview.imagePath ? "Sent a photo" : "Saved a moment") : "Original message unavailable",
      sender: preview?.authorName || members.find(item => item.id === preview?.authorId)?.name || "Circle member",
      authorId: preview?.authorId, count: `${memory.messageCount} ${memory.messageCount === 1 ? "message" : "messages"}`,
      date: shortDate(memory.firstAt), mediaUrl: album?.coverUrl, imagePath: preview?.imagePath,
    } };
  });
  const jokeCards = jokes.map(memory => {
    const preview = memory.preview.find(item => item.available) || memory.preview[0];
    return { memory, card: {
      id: memory.id, title: memory.title, subtitle: memory.description || "A line your Circle still quotes",
      quote: preview?.available ? preview.body || (preview.imagePath ? "Sent a photo" : "Saved a moment") : "Original message unavailable",
      sender: preview?.authorName || members.find(item => item.id === preview?.authorId)?.name || "Circle member",
      authorId: preview?.authorId, count: `${memory.messageCount} ${memory.messageCount === 1 ? "message" : "messages"}`,
      date: shortDate(memory.firstAt), imagePath: preview?.imagePath,
    } };
  });

  return <>
    <section className="circle-v2-section circle-memory-home-section" aria-label="Message Collections">
      {heading("Message Collections", "SAVED FROM CHAT", onViewCollections)}
      {collectionCards.length ? <CircleSceneReel label="Message collections" className="circle-v2-medium-reel">{collectionCards.map(({ memory, card }) => <MemoryPreviewCard key={card.id} card={card} kind="collection" members={members} onClick={() => onOpenCollection(memory)} />)}</CircleSceneReel>
        : showSamples ? <CircleSceneReel label="Sample message collections" className="circle-v2-medium-reel">{sampleCollections.map(card => <MemoryPreviewCard key={card.id} card={card} kind="collection" members={members} onClick={onViewCollections} />)}</CircleSceneReel>
        : <button type="button" className="circle-memory-home-empty" onClick={onViewCollections}><MessageCircle size={21} /><span><strong>Save the chat worth keeping</strong><small>Hold a message in group chat to start a collection.</small></span><ChevronRight size={18} /></button>}
    </section>
    <section className="circle-v2-section circle-memory-home-section" aria-label="Inside Jokes">
      {heading("Inside Jokes", "THE GROUP LORE", onViewJokes)}
      {jokeCards.length ? <CircleSceneReel label="Inside jokes" className="circle-v2-medium-reel">{jokeCards.map(({ memory, card }) => <MemoryPreviewCard key={card.id} card={card} kind="joke" members={members} onClick={() => onOpenJoke(memory)} />)}</CircleSceneReel>
        : showSamples ? <CircleSceneReel label="Sample inside jokes" className="circle-v2-medium-reel">{sampleJokes.map(card => <MemoryPreviewCard key={card.id} card={card} kind="joke" members={members} onClick={onViewJokes} />)}</CircleSceneReel>
        : <button type="button" className="circle-memory-home-empty is-joke" onClick={onViewJokes}><Smile size={21} /><span><strong>Every Circle has a first joke</strong><small>Save that one line everyone keeps quoting.</small></span><ChevronRight size={18} /></button>}
    </section>
  </>;
}
