'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowUpRight, BookmarkPlus, CalendarDays, Check, Clock3, Copy, Handshake, HeartHandshake, ImagePlus, LockKeyhole, Megaphone, MessageCircle, MoreVertical, Reply, Send, UsersRound, X, BarChart3 } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore-v2';
import { useCirclesStore } from '@/stores/useCirclesStore';
import { CHAT_KINDS, type ChatInteractionKind, type ChatSource } from '@/lib/chatContext';
import { circleChatService, type CircleChatMessage, type CircleChatReaction, type CircleReplyPreview } from '@/middleware/services/circle-chat.service';
import { CircleChatImage, CircleReplyGesture } from './CircleChatMedia';
import { useCircleJail } from '@/hooks/useCircleJail';
import type { CircleJailCase } from '@/stores/useCircleJailStore';
import { PREVIEW_JAIL_AVATAR_URL, useJailStore } from '@/stores/useJailStore';
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import { CircleChatJailCard, DemoCircleChatJailCard } from './CircleChatJailCard';
import { useCircleChat } from './useCircleChat';
import './circle-chat.css';
import '../ui/card-source.css';
import type { CardSourceTarget } from '@/lib/cardSource';
import { revealCardSource } from '@/lib/sourceNavigation';
import '../chat/chat-presentation.css';
import { joinsChatGroup } from '../chat/chatPresentation';
import { useChatViewport } from '../chat/useChatViewport';
import { useTextBubbleFit } from '../chat/useTextBubbleFit';
import { HostedPollCard } from '../polls/HostedPollCard';
import '../polls/hosted-poll.css';
import { DarrenSuggestionInline } from '../intelligence/DarrenSuggestionInline';
import { useDarrenSession } from '../intelligence/useDarrenSession';
import { Avatar } from '../ui/Avatar';
import { isPlaceholderAvatarUrl } from '../ui/Avatar';
import { useAvatarStore } from '@/stores/avatarStore';
import { SaveConversationSheet } from './SaveConversationSheet';
import { getDailyGroupActivity } from '@/lib/dailyGroupActivity';
import { groupChatPlayCards, playCardForChatPreview } from '@/lib/groupChatShowcase';
import { StickmanBody } from './StickmanBody';
import '../screens/group-pulse.css';

const icons = { dare: Megaphone, truth: MessageCircle, prediction: Clock3, deal: Handshake, promise: HeartHandshake, rumour: MessageCircle, custom: BarChart3, jail: LockKeyhole, poll: BarChart3 };
const chatCardCopy: Record<ChatInteractionKind, { label: string; action: string; accent: string; surface: string; detail: string }> = {
  rumour: { label: 'Rumour started', action: 'Weigh in', accent: '#ff8bb3', surface: '#21161d', detail: 'Circle only' },
  custom: { label: 'Custom card', action: 'Make your choice', accent: '#f4e273', surface: '#242015', detail: 'Circle only' },
  dare: { label: 'Dare given', action: 'Take the Dare', accent: '#ff6962', surface: '#21161d', detail: 'For the crew' },
  truth: { label: 'Truth asked', action: 'See the Truth', accent: '#ff8bb3', surface: '#21171e', detail: 'Answer honestly' },
  prediction: { label: 'Prediction made', action: 'Make your call', accent: '#4ade80', surface: '#102219', detail: 'Closes tonight' },
  deal: { label: 'Deal made', action: 'View the Deal', accent: '#7dd3fc', surface: '#12212a', detail: 'Circle agreement' },
  promise: { label: 'Promise made', action: 'See the Promise', accent: '#be9aff', surface: '#182118', detail: 'Keep the receipts' },
  jail: { label: 'Jail vote', action: 'Cast your vote', accent: '#f3d777', surface: '#242015', detail: 'Votes close tonight' },
  poll: { label: 'Poll', action: 'Vote now', accent: '#6ee7a0', surface: '#13231b', detail: 'Circle only' },
};
// Development-only chat fixture. It deliberately lives in the conversation,
// not above it, and is never stored or submitted. Set this to false to hide it.
const SHOW_TEMPORARY_CHAT_PREVIEW = process.env.NEXT_PUBLIC_DARE_CHAT_PREVIEW_FIXTURES !== 'false';
const NO_REACTIONS: CircleChatReaction[] = [];
const jailHeaderPlea = ['Let me out!', "I'm sorry!", 'One more chance?', 'I learned my lesson!', 'It was a joke!'];

function JailHeaderPortrait({ photos, name }: { photos: string[]; name: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const photo = photos.find(src => !failed.includes(src));
  return <span className="chat-header-jail-portrait">
    {photo ? <Image src={photo} alt="" width={32} height={32} unoptimized onError={() => setFailed(previous => [...previous, photo])} /> : <Avatar alt={name} size={32} fallbackArtwork="simple-face" disableRealtime />}
  </span>;
}

function temporaryChatPreview(circleId: string, anchorTime: number, dailyPrompt: string): CircleChatMessage[] {
  const dayStart = new Date(anchorTime).setHours(0, 0, 0, 0);
  const started = Math.max(anchorTime - 2 * 60 * 60_000, dayStart + 55 * 60_000);
  const message = (id: string, authorId: string, authorName: string, body: string, seq: number): CircleChatMessage => ({
    id, circle_id: circleId, author_id: authorId, author_name: authorName, body, seq,
    created_at: new Date(started + seq * 3 * 60_000).toISOString(), source_message_id: null, interaction_kind: null, interaction_id: null,
    status: null, demo: true,
  });
  const card = (id: string, authorId: string, authorName: string, body: string, seq: number, kind: ChatInteractionKind, sourceId: string): CircleChatMessage => ({
    ...message(id, authorId, authorName, body, seq), interaction_kind: kind, source_message_id: sourceId,
  });
  const photo = (id: string, authorId: string, authorName: string, body: string, seq: number, imagePath: string): CircleChatMessage => ({
    ...message(id, authorId, authorName, body, seq), image_path: imagePath,
  });

  return [
    message('demo-chat-morning-check', 'demo-riya', 'Riya', 'Good morning. Who is actually awake today?', -13),
    message('demo-chat-morning-coffee', 'demo-kabir', 'Kabir', 'Me. Second coffee already, so barely.', -12),
    message('demo-chat-morning-class', 'demo-priya', 'Priya', 'I have class in ten mins and still have one shoe on.', -11),
    message('demo-chat-morning-photo', 'demo-maya', 'Maya', 'Someone please send proof of this one-shoe situation.', -10),
    message('demo-chat-daily-notice', 'demo-dev', 'Dev', `Today's group challenge is up: ${dailyPrompt}`, -9),
    message('demo-chat-daily-reaction', 'demo-sneha', 'Sneha', 'Arre this one is actually fun. We have to do it.', -8),
    message('demo-chat-daily-tag', 'demo-riya', 'Riya', 'Priya, you started this. First answer is yours.', -7),
    message('demo-chat-daily-answer', 'demo-priya', 'Priya', "Give me five mins, I'm thinking. And yes, I have both shoes now.", -6),
    message('demo-chat-daily-tease', 'demo-kabir', 'Kabir', 'Screenshotting this for when you disappear later.', -5),
    message('demo-chat-daily-lunch', 'demo-maya', 'Maya', 'Anyone free after class? I need chai and some gossip.', -4),
    message('demo-chat-daily-yes', 'demo-sneha', 'Sneha', 'In. But we are getting actual food this time.', -3),
    message('demo-chat-daily-food', 'demo-arjun', 'Arjun', 'I vote biryani, obviously.', -2),
    message('demo-chat-daily-rooftop', 'demo-riya', 'Riya', 'First send last night’s photos. Then we plan tonight.', -1),
    message('demo-chat-rooftop', 'demo-maya', 'Maya', 'Arre, who has the rooftop photos from last night?', 1),
    message('demo-chat-fries', 'demo-riya', 'Riya', 'I do. Half of them are Kabir eating fries.', 2),
    photo('demo-chat-rooftop-selfie', 'demo-riya', 'Riya', 'Found one where everyone looks normal for once.', 2.5, '/images/circle/chat-rooftop-selfie.webp'),
    message('demo-chat-consistency', 'demo-kabir', 'Kabir', 'That is called consistency.', 3),
    message('demo-chat-hair', 'demo-priya', 'Priya', 'Send mine na, for once my hair cooperated.', 4),
    message('demo-chat-blink', 'demo-dev', 'Dev', 'You blinked in every single one 😭', 5),
    message('demo-chat-reputation', 'demo-priya', 'Priya', 'Delete those. I have a reputation.', 6),
    message('demo-chat-album', 'demo-arjun', 'Arjun', 'Too late, Riya made a whole album.', 7),
    message('demo-chat-decent', 'demo-riya', 'Riya', 'Relax, only the decent ones are going up.', 8),
    message('demo-chat-early', 'demo-sneha', 'Sneha', "Can we plan something that doesn't end at 2 AM this time?", 9),
    message('demo-chat-chai', 'demo-maya', 'Maya', 'Chai after class? 6ish?', 10),
    photo('demo-chat-chai-selfie', 'demo-maya', 'Maya', 'That little stall from last week?', 10.5, '/images/circle/chat-chai-selfie.webp'),
    message('demo-chat-watery', 'demo-kabir', 'Kabir', 'Pakka. But not that place with the watery chai.', 11),
    message('demo-chat-cup', 'demo-dev', 'Dev', "One bad cup and you'll never let me forget it.", 12),
    message('demo-chat-charger', 'demo-priya', 'Priya', "Also, who has my charger? It's vanished.", 13),
    message('demo-chat-bag', 'demo-arjun', 'Arjun', "Check Kabir's bag. That's where everything ends up.", 14),
    message('demo-chat-sunglasses', 'demo-kabir', 'Kabir', 'Found it. Also found your sunglasses 😂', 15),
    message('demo-chat-biryani', 'demo-maya', 'Maya', "Okay, chai first. Biryani later if everyone's still alive.", 16),
    message('demo-chat-main-plan', 'demo-riya', 'Riya', "Biryani is the main plan, don't downgrade it.", 17),
    message('demo-chat-table', 'demo-kabir', 'Kabir', "Table's booked for 8. Please be on time for once.", 18),
    message(groupChatPlayCards.deal.sourceId, 'demo-arjun', 'Arjun', groupChatPlayCards.deal.sourceText, 19),
    card(groupChatPlayCards.deal.chatId, 'demo-riya', 'Riya', groupChatPlayCards.deal.statement, 20, 'deal', groupChatPlayCards.deal.sourceId),
    message('demo-chat-kebab', 'demo-sneha', 'Sneha', "Fine, ordering extra kebab if he's paying.", 21),
    message('demo-chat-paneer', 'demo-dev', 'Dev', "I'll take the paneer one, don't fight me.", 22),
    message('demo-chat-raita', 'demo-kabir', 'Kabir', 'And before you all say no, I am getting two plates of raita.', 23),
    message('demo-chat-reel-found', 'demo-riya', 'Riya', "Wait, my camera roll just showed me Sneha's 2020 reel.", 24),
    message('demo-chat-towel', 'demo-priya', 'Priya', 'The towel transition? I remember every second.', 25),
    message(groupChatPlayCards.dare.sourceId, 'demo-sneha', 'Sneha', groupChatPlayCards.dare.sourceText, 26),
    card(groupChatPlayCards.dare.chatId, 'demo-kabir', 'Kabir', groupChatPlayCards.dare.statement, 27, 'dare', groupChatPlayCards.dare.sourceId),
    message('demo-chat-dare-laugh', 'demo-maya', 'Maya', "Kabir actually made it a dare. I'm crying.", 28),
    message('demo-chat-drafts', 'demo-sneha', 'Sneha', "I hate you all. But I'll consider it.", 29),
    message('demo-chat-where', 'demo-maya', 'Maya', 'Speaking of the restaurant, Arjun, where are you?', 30),
    message(groupChatPlayCards.prediction.sourceId, 'demo-arjun', 'Arjun', groupChatPlayCards.prediction.sourceText, 31),
    card(groupChatPlayCards.prediction.chatId, 'demo-maya', 'Maya', groupChatPlayCards.prediction.statement, 32, 'prediction', groupChatPlayCards.prediction.sourceId),
    message('demo-chat-voted-no', 'demo-riya', 'Riya', 'I voted no. Respectfully.', 33),
    message('demo-chat-location', 'demo-kabir', 'Kabir', 'Send live location, not another mirror selfie.', 34),
    message('demo-chat-mirror', 'demo-maya', 'Maya', 'He actually sent a mirror selfie. Still at home.', 35),
    message('demo-chat-five-minutes', 'demo-priya', 'Priya', "Again '5 mins'? Straight to jail.", 36),
    card('demo-chat-jail', 'demo-maya', 'Maya', 'Arjun, explain the 5 mins.', 37, 'jail', 'demo-chat-five-minutes'),
    message('demo-chat-jail-laugh-1', 'demo-dev', 'Dev', 'Arre, jail before biryani? Someone pass him raita through the bars 😂', 38),
    message('demo-chat-jail-laugh-2', 'demo-arjun', 'Arjun', 'Auto booking now yaar. You lot are impossible.', 39),
  ];
}

const previewAvatarSrc: Record<string, string> = {
  'demo-maya': '/images/feed-avatars/maya.webp',
  'demo-riya': '/images/feed-avatars/riya.webp',
  'demo-priya': '/images/feed-avatars/priya.webp',
  'demo-kabir': '/images/feed-avatars/kabir.webp',
  'demo-dev': '/images/feed-avatars/dev.webp',
  'demo-arjun': '/images/feed-avatars/arjun.webp',
  'demo-sneha': '/images/dare-previews/sneha-reel.webp',
};

const pulsePortraits: Record<string, string> = {
  priya: '/images/feed-avatars/priya.webp', maya: '/images/feed-avatars/maya.webp',
  riya: '/images/feed-avatars/riya.webp', kabir: '/images/feed-avatars/kabir.webp',
  dev: '/images/feed-avatars/dev.webp', arjun: '/images/feed-avatars/arjun.webp',
  isha: '/images/feed-avatars/isha.webp', sneha: '/images/dare-previews/sneha-reel.webp',
};
const pulsePortraitFor = (name: string) => pulsePortraits[name.trim().split(/\s+/)[0]?.toLowerCase() || ''];

export function CircleChatEntry({ onClick }: { onClick: () => void }) {
  const circle = useCirclesStore(state => state.circles.find(item => item.id === state.activeId));
  if (!circle) return null;
  return <button type="button" className="circle-chat-entry" onClick={onClick}>
    <span className="circle-chat-entry-avatar"><Image src="/images/circle/night-friends.webp" alt="" width={80} height={80} sizes="68px" /></span>
    <span><strong>{circle.name}</strong><small>Group chat · where the lore starts</small></span>
    <ArrowUpRight size={19} />
  </button>;
}

export function ChatSourceQuote({ source }: { source: ChatSource }) {
  return <blockquote className="chat-source-quote"><small>{source.demo ? 'Preview message from' : 'Started with'} {source.author_name}</small><p>{source.body || 'Photo'}</p></blockquote>;
}

function Message({ message, mine, authorAvatar, followedByCard, linkedToPrevious, onCreate, onOpen, onOpenJailPreview, onReply, onRetry, joinedBefore, joinedAfter, sourceMessage, jailCase, jailNow, onJailVote, userId, selectionMode, selected, onToggleSelection, reactions, onReact }: {
  message: CircleChatMessage; mine: boolean; onCreate: (source: ChatSource) => void;
  authorAvatar?: string; followedByCard: boolean; linkedToPrevious: boolean;
  onOpen: (message: CircleChatMessage) => void; onRetry: () => void;
  onOpenJailPreview?: () => void;
  onReply: (message: CircleChatMessage) => void;
  joinedBefore: boolean; joinedAfter: boolean; sourceMessage?: CircleChatMessage;
  jailCase?: CircleJailCase; jailNow: number; userId: string; onJailVote: (id: string, send: boolean) => Promise<unknown>;
  selectionMode: boolean; selected: boolean; onToggleSelection: (message: CircleChatMessage) => void;
  reactions: CircleChatReaction[]; onReact: (message: CircleChatMessage, emoji: string) => void;
}) {
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const held = useRef(false);
  const interactive = !message.delivery;
  const cancel = () => { if (hold.current) clearTimeout(hold.current); hold.current = null; };
  useEffect(() => cancel, []);
  const start = (event: PointerEvent) => {
    if (event.button !== 0 || !interactive || selectionMode) return;
    origin.current = { x: event.clientX, y: event.clientY };
    held.current = false;
    cancel();
    hold.current = setTimeout(() => { held.current = true; onCreate(message); hold.current = null; }, 430);
  };
  const kind = message.interaction_kind;
  const textBubbleRef = useTextBubbleFit(message.body, !kind && !message.image_path && !message.reply_preview);
  const card = kind ? chatCardCopy[kind] : null;
  const pulsePerson = message.id === groupChatPlayCards.dare.chatId ? 'Sneha' : message.author_name || 'Friend';
  const previewRight = Boolean(message.demo && !kind && message.author_id === 'demo-riya');
  const showAvatar = !kind && !mine && !previewRight && (message.demo ? message.author_id.startsWith('demo-') : true);
  const motionState = message.delivery === 'sending' ? 'is-sending' : mine ? 'is-sent' : 'is-received';
  const avatar = showAvatar && (joinedAfter
    ? <span className="chat-avatar-spacer" aria-hidden="true" />
    : message.demo
    ? <span className="chat-preview-avatar" role="img" aria-label={`${message.author_name}'s profile picture`}><Image src={previewAvatarSrc[message.author_id] || '/images/circle/night-friends.webp'} alt="" width={26} height={26} unoptimized /></span>
    : <span className="chat-message-avatar"><Avatar src={authorAvatar || ''} alt={message.author_name} fallbackText={message.author_name} size={26} userId={message.author_id} /></span>);
  return <article data-circle-message-id={message.id} className={`circle-chat-message ${mine ? 'is-mine' : ''} ${showAvatar ? 'has-chat-avatar' : ''} ${followedByCard ? 'is-followed-by-card' : ''} ${linkedToPrevious ? 'is-linked-card' : ''} ${previewRight ? 'is-preview-right' : ''} ${motionState} ${joinedBefore ? 'is-joined-before' : ''} ${joinedAfter ? 'is-joined-after' : ''} ${selectionMode && interactive && !message.demo ? 'is-selectable' : ''} ${selected ? 'is-selected' : ''}`} onClickCapture={event => { if (selectionMode && interactive) { event.preventDefault(); event.stopPropagation(); if (!message.demo) onToggleSelection(message); } }}>
    {!mine && !previewRight && !joinedBefore && <small className="chat-author">{message.author_name}</small>}
    <CircleReplyGesture enabled={interactive && !selectionMode} onMove={cancel} onReply={() => { if (!held.current) onReply(message); }}>
    <div className="chat-message-line">
      {!previewRight && avatar}
      <div className="chat-bubble" ref={textBubbleRef} tabIndex={interactive && !kind ? 0 : undefined} role={interactive && !kind ? 'button' : undefined}
        aria-label={interactive && !kind ? `Message from ${message.author_name}: ${message.body}. ${selectionMode ? selected ? 'Deselect message' : 'Select message' : 'Open actions'}` : undefined}
        onKeyDown={event => {
          if (selectionMode && interactive && !message.demo && event.currentTarget === event.target && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onToggleSelection(message); }
          else if (!selectionMode && interactive && event.key.toLowerCase() === 'r') { event.preventDefault(); onReply(message); }
          else if (!selectionMode && interactive && !kind && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onCreate(message); }
        }}
        onPointerDown={start} onPointerUp={cancel} onPointerCancel={cancel} onPointerLeave={cancel}
        onPointerMove={event => { if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 9) cancel(); }}
        onContextMenu={event => { event.preventDefault(); if (selectionMode && interactive) { if (!message.demo) onToggleSelection(message); } else if (interactive) onCreate(message); }}>
        {kind === 'poll' && message.interaction_id ? <HostedPollCard pollId={message.interaction_id} compact /> : kind === 'jail' && message.demo ? <DemoCircleChatJailCard circleId={message.circle_id} sourceMessage={sourceMessage} userId={userId} now={jailNow} onOpen={() => onOpenJailPreview?.()} /> : kind === 'jail' ? <CircleChatJailCard item={jailCase} sourceMessage={sourceMessage} userId={userId} now={jailNow} onVote={onJailVote} onOpen={() => onOpen(message)} /> : kind && card ? <button className="chat-interaction-card group-pulse-card" data-kind={kind} data-card-kind={kind} data-preview-play-card={message.demo && playCardForChatPreview(message.id) ? '' : undefined} onClick={() => { if ((!message.demo || playCardForChatPreview(message.id)) && !held.current) onOpen(message); held.current = false; }}>
          <span className="group-pulse-copy"><small>{kind.toUpperCase()} MADE IN GROUP CHAT</small><strong>{message.body}</strong><span>{message.demo && playCardForChatPreview(message.id) ? kind === 'dare' ? 'Open Dare' : 'Open in Play' : card.action} <ArrowUpRight size={16} /></span></span>
          <span className="group-pulse-art" aria-hidden="true"><StickmanBody label={pulsePerson} avatar={pulsePortraitFor(pulsePerson)} color="#f4f0ec" statusId={kind === 'dare' ? 'music' : 'available'} compact activityProps /></span>
        </button> : <>
          {message.reply_preview && <div className="circle-inline-reply">
            {message.reply_preview.image_path && <CircleChatImage path={message.reply_preview.image_path} alt="Photo being replied to" thumbnail />}
            <span><strong>{message.reply_preview.author_name}</strong><span>{message.reply_preview.body || 'Photo'}</span></span>
          </div>}
          {message.image_path && <CircleChatImage path={message.image_path} alt={message.body || `Photo from ${message.author_name}`} />}
          {message.body && <p data-chat-text>{message.body}</p>}
        </>}
      </div>
    </div>
    </CircleReplyGesture>
    {reactions.length > 0 && <div className="circle-message-reactions">{[...new Set(reactions.map(item => item.emoji))].map(emoji => <button type="button" key={emoji} aria-label={`${reactions.filter(item => item.emoji === emoji).length} ${emoji} reactions. React`} aria-pressed={reactions.some(item => item.emoji === emoji && item.user_id === userId)} onClick={() => onReact(message, emoji)}>{emoji}<span>{reactions.filter(item => item.emoji === emoji).length}</span></button>)}</div>}
    {message.delivery && <small className="chat-delivery">
      {message.delivery === 'sending' && 'Sending…'}
      {message.delivery === 'failed' && <button onClick={onRetry}>Not sent · Retry</button>}
    </small>}
  </article>;
}

function InteractionPicker({ source, onClose, onSelect, onReply, onCopy, onSave, onReact }: { source: ChatSource; onClose: () => void; onSelect: (kind: ChatInteractionKind) => void; onReply: () => void; onCopy: () => void; onSave: () => void; onReact: (emoji: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const pickerPress = useRef(false);
  const [showReactions, setShowReactions] = useState(false);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="chat-picker" onCancel={onClose}
    onPointerDownCapture={event => { pickerPress.current = true; backdropPress.current = event.target === event.currentTarget; }}
    onPointerCancel={() => { pickerPress.current = false; backdropPress.current = false; }}
    onClickCapture={event => {
      // A touch release can also click a newly displayed option under the finger.
      // Pointer clicks must start inside the picker; keyboard activation stays valid.
      if (event.detail > 0 && !pickerPress.current) { event.preventDefault(); event.stopPropagation(); }
      pickerPress.current = false;
    }}
    onClick={event => {
      // Releasing the long-press can land on the newly opened backdrop. Only
      // dismiss when a fresh press actually started on that backdrop.
      if (backdropPress.current && event.target === event.currentTarget) onClose();
      backdropPress.current = false;
    }}>
    <div className="chat-picker-content">
      <div className="chat-picker-grip" />
      <header><div><small>FAMOUS LAST WORDS?</small><h2>Make it a thing.</h2></div><button aria-label="Close" onClick={onClose}><X size={21} /></button></header>
      <ChatSourceQuote source={source} />
      <div className="circle-message-actions">
        {!source.demo && <button type="button" onClick={onSave}><BookmarkPlus size={19} />Save to Memories</button>}
        {!source.demo && <button type="button" onClick={onReply}><Reply size={19} />Reply</button>}
        {!source.demo && <button type="button" onClick={() => setShowReactions(value => !value)}><span aria-hidden="true">♡</span>React</button>}
        {source.body && <button type="button" onClick={onCopy}><Copy size={18} />Copy</button>}
      </div>
      {showReactions && <div className="circle-message-reaction-picker" role="group" aria-label="Choose a reaction">{['❤️','😂','🔥','🥹','👏','😮'].map(emoji => <button type="button" key={emoji} aria-label={`React ${emoji}`} onClick={() => onReact(emoji)}>{emoji}</button>)}</div>}
      <p className="chat-picker-group-label">MAKE IT A THING</p>
      <div className="chat-picker-options">{(Object.keys(CHAT_KINDS) as ChatInteractionKind[]).map(kind => {
        const Icon = icons[kind]; const meta = CHAT_KINDS[kind];
        return <button key={kind} style={{ '--chat-accent': meta.color } as CSSProperties} onClick={() => onSelect(kind)}>
          <span><Icon size={22} /></span><strong>{meta.label}</strong><small>{meta.hint}</small>
        </button>;
      })}</div>
      <p className="chat-picker-footnote">{source.demo ? 'Preview message. Choose a real Circle member in the next screen.' : 'Same Dare rules. This message stays attached.'}</p>
    </div>
  </dialog>;
}

export function CircleChatScreen({ onBack, onCreate, onOpen, onOpenJail, onOpenGroupHub, onOpenMembers, onOpenIdentity, sourceTarget, onSourceHandled, activityTargetId, onCreateDailyPhoto, storyDraft, onStoryDraftHandled }: {
  storyDraft?: { id: string; authorName: string; caption: string; mediaUrl: string } | null; onStoryDraftHandled?: () => void;
  sourceTarget?: CardSourceTarget | null; onSourceHandled?: () => void;
  activityTargetId?: string;
  onCreateDailyPhoto?: () => void;
  onOpenJail?: (preview: boolean) => void;
  onOpenGroupHub?: () => void;
  onOpenMembers?: () => void; onOpenIdentity?: () => void;
  onBack: () => void; onCreate: (kind: ChatInteractionKind, source: ChatSource) => void;
  onOpen: (message: CircleChatMessage) => void;
}) {
  const user = useAuthStore(state => state.user);
  const circle = useCirclesStore(state => state.circles.find(item => item.id === state.activeId));
  if (!user || !circle) return null;
  return <CircleChatRoom key={`${user.id}:${circle.id}:${circle.chatEpoch}`} circle={circle} user={{ id: user.id, name: user.displayName || user.username || 'You' }} onBack={onBack} onCreate={onCreate} onOpen={onOpen} onOpenJail={onOpenJail} onOpenGroupHub={onOpenGroupHub} onOpenMembers={onOpenMembers} onOpenIdentity={onOpenIdentity} sourceTarget={sourceTarget} onSourceHandled={onSourceHandled} activityTargetId={activityTargetId} onCreateDailyPhoto={onCreateDailyPhoto} storyDraft={storyDraft} onStoryDraftHandled={onStoryDraftHandled} />;
}

function CircleChatRoom({ circle, user, onBack, onCreate, onOpen, onOpenJail, onOpenGroupHub, onOpenMembers, onOpenIdentity, sourceTarget, onSourceHandled, activityTargetId, onCreateDailyPhoto, storyDraft, onStoryDraftHandled }: {
  storyDraft?: { id: string; authorName: string; caption: string; mediaUrl: string } | null; onStoryDraftHandled?: () => void;
  sourceTarget?: CardSourceTarget | null; onSourceHandled?: () => void;
  activityTargetId?: string;
  onCreateDailyPhoto?: () => void;
  circle: { id: string; name: string; avatar: string; chatEpoch: string; darrenEnabled: boolean; members: { id: string; name: string; avatar?: string }[] }; user: { id: string; name: string };
  onOpenJail?: (preview: boolean) => void;
  onOpenGroupHub?: () => void;
  onOpenMembers?: () => void; onOpenIdentity?: () => void;
  onBack: () => void; onCreate: (kind: ChatInteractionKind, source: ChatSource) => void; onOpen: (message: CircleChatMessage) => void;
}) {
  const showcaseMode = useShowcaseMode();
  const dailyActivity = getDailyGroupActivity(circle.id);
  const chat = useCircleChat(circle.id, user.id, user.name, circle.chatEpoch);
  const dailyParticipantCount = new Set(chat.messages.filter(message => message.body.includes(dailyActivity.prompt)).map(message => message.author_id)).size;
  const reloadCircles = useCirclesStore(state => state.load);
  useEffect(() => {
    if (chat.darrenSettingVersion) void reloadCircles(user.id);
  }, [chat.darrenSettingVersion, reloadCircles, user.id]);
  const jail = useCircleJail(circle.id);
  const jailPreview = useJailStore(state => state.session);
  const storedAvatars = useAvatarStore(state => state.userAvatars);
  const ownAvatar = useAvatarStore(state => state.globalAvatar);
  const jailedMember = jail.activeCase ? circle.members.find(member => member.id === jail.activeCase?.target_id) : undefined;
  const muted = jail.activeCase?.target_id === user.id;
  const [jailError, setJailError] = useState('');
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  useEffect(() => {
    if (!headerMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setHeaderMenuOpen(false); };
    const closeOutside = (event: globalThis.PointerEvent) => { if (!(event.target as Element).closest('.chat-header-menu, .chat-header-more')) setHeaderMenuOpen(false); };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOutside);
    return () => { document.removeEventListener('keydown', closeOnEscape); document.removeEventListener('pointerdown', closeOutside); };
  }, [headerMenuOpen]);
  const jailCreating = useRef(false);
  const messages = showcaseMode ? chat.messages : chat.messages.filter((message) => !message.demo);
  const darrenEnabled = circle.darrenEnabled && !chat.darrenDisabled;
  const darren = useDarrenSession({ circleId: circle.id, enabled: darrenEnabled, userId: user.id, members: circle.members, messages, loading: chat.loading, version: chat.darrenVersion, settingVersion: chat.darrenSettingVersion });
  // The preview sits after the history present when this room opened. Messages
  // sent or received during this visit follow it, retaining the live chat flow.
  const [previewAnchor] = useState(Date.now);
  const previewHistory = messages.filter(message => new Date(message.created_at).getTime() <= previewAnchor);
  const recentMessages = messages.filter(message => new Date(message.created_at).getTime() > previewAnchor);
  const showPreview = showcaseMode && !chat.loading && SHOW_TEMPORARY_CHAT_PREVIEW;
  const previewJailedMember = process.env.NODE_ENV !== 'production' && showPreview && !jail.activeCase && jailPreview?.preview
    ? { id: jailPreview.prisoner.id, name: jailPreview.prisoner.name, avatar: PREVIEW_JAIL_AVATAR_URL }
    : undefined;
  const headerJailedMember = jailedMember || previewJailedMember;
  const memberPhoto = (member: { id: string; avatar?: string }) => [member.id === user.id ? ownAvatar : '', storedAvatars[member.id], member.avatar || ''].filter((src): src is string => Boolean(src) && !isPlaceholderAvatarUrl(src));
  const jailHeaderPhotos = [...new Set([
    ...(headerJailedMember ? memberPhoto(headerJailedMember) : []),
    ...circle.members.flatMap(member => memberPhoto(member)),
  ])];
  const showJailHeader = Boolean(jail.activeCase || previewJailedMember);
  const [jailPleaIndex, setJailPleaIndex] = useState(0);
  const [previewReplies, setPreviewReplies] = useState<CircleChatMessage[]>([]);
  const previewMessages = showPreview
    ? [...previewHistory, ...temporaryChatPreview(circle.id, previewAnchor, dailyActivity.prompt), ...recentMessages, ...previewReplies]
    : messages;
  const viewport = useChatViewport<HTMLElement>();
  const [text, setText] = useState('');
  const [storyContext, setStoryContext] = useState<typeof storyDraft>(null);
  const [reply, setReply] = useState<CircleReplyPreview | null>(null);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [showAttachments, setShowAttachments] = useState(false);
  const [showPollComposer, setShowPollComposer] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOne, setPollOne] = useState('');
  const [pollTwo, setPollTwo] = useState('');
  const [pollHours, setPollHours] = useState<1 | 24 | 168>(24);
  const [creatingPoll, setCreatingPoll] = useState(false);
  const uploadLock = useRef(false);
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => () => { if (photo?.url) URL.revokeObjectURL(photo.url); }, [photo?.url]);
  const composerInput = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!storyDraft) return;
    setStoryContext(storyDraft);
    onStoryDraftHandled?.();
    requestAnimationFrame(() => composerInput.current?.focus({ preventScroll: true }));
  }, [storyDraft, onStoryDraftHandled]);
  const feed = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (activityTargetId !== dailyActivity.id || chat.loading) return;
    nearBottom.current = false;
    const reveal = () => feed.current?.querySelector<HTMLElement>('[data-daily-activity]')?.scrollIntoView({ block: 'center', behavior: 'auto' });
    const timers = [120, 420, 900].map(delay => window.setTimeout(reveal, delay));
    return () => timers.forEach(window.clearTimeout);
  }, [activityTargetId, dailyActivity.id, chat.loading, previewMessages.length]);
  const nearBottom = useRef(!sourceTarget);
  const [sourceToReveal, setSourceToReveal] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState('');
  useEffect(() => {
    if (!sourceTarget || sourceTarget.circleId !== circle.id || chat.loading) return;
    let cancelled = false;
    nearBottom.current = false;
    setSourceError('');
    if (sourceTarget.id.startsWith('demo-chat-') && showcaseMode) {
      setSourceToReveal(sourceTarget.id);
      onSourceHandled?.();
      return;
    }
    void chat.focusSource(sourceTarget.id).then(() => {
      if (!cancelled) { setSourceToReveal(sourceTarget.id); onSourceHandled?.(); }
    }).catch(() => { if (!cancelled) { setSourceError('This message is no longer available.'); onSourceHandled?.(); } });
    return () => { cancelled = true; };
  }, [sourceTarget?.requestId, circle.id, chat.loading]);
  useEffect(() => {
    if (!sourceToReveal) return;
    let clean = () => {};
    const reveal = () => {
      const target = feed.current?.querySelector<HTMLElement>('[data-circle-message-id="' + sourceToReveal + '"]');
      if (!target) return;
      clean();
      clean = revealCardSource(target);
      // Deep showcase history can be thousands of pixels below real messages.
      // Land on the card immediately before another viewport update can pin the feed.
      if (sourceToReveal.startsWith('demo-chat-')) target.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
    reveal();
    const retries = [120, 420, 900].map(delay => window.setTimeout(reveal, delay));
    const timer = setTimeout(() => setSourceToReveal(null), 2700);
    return () => { clean(); retries.forEach(window.clearTimeout); clearTimeout(timer); };
  }, [sourceToReveal, previewMessages.length]);
  useLayoutEffect(() => {
    const input = composerInput.current;
    if (!input) return;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 112)}px`;
    if (document.activeElement === input && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [text]);
  const [source, setSource] = useState<ChatSource | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [rangeMessages, setRangeMessages] = useState<CircleChatMessage[]>([]);
  const [rangeStartId, setRangeStartId] = useState<string | null>(null);
  const [saveSheetOpen, setSaveSheetOpen] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [reactions, setReactions] = useState<CircleChatReaction[]>([]);
  const reactionsByMessage = useMemo(() => {
    const rows = new Map<string, CircleChatReaction[]>();
    for (const reaction of reactions) rows.set(reaction.message_id, [...(rows.get(reaction.message_id) || []), reaction]);
    return rows;
  }, [reactions]);
  useEffect(() => {
    let active = true;
    void circleChatService.reactions(messages.filter(item => !item.demo && !item.delivery).map(item => item.id))
      .then(rows => { if (active) setReactions(rows); })
      .catch(() => { if (active) setReactions([]); });
    return () => { active = false; };
  }, [messages, chat.reactionVersion]);
  const reactToMessage = (message: CircleChatMessage, emoji: string) => {
    if (message.demo || message.delivery) return;
    void circleChatService.toggleReaction(message.id, emoji).then(async () => {
      setReactions(await circleChatService.reactions(messages.filter(item => !item.demo && !item.delivery).map(item => item.id)));
    }).catch(() => setSaveNotice('Could not save reaction. Try again.'));
  };
  const selectionMode = selectedMessageIds.length > 0;
  const selectedMessages = [...new Map([...messages, ...rangeMessages].filter(message => selectedMessageIds.includes(message.id) && !message.demo && !message.delivery).map(message => [message.id, message])).values()];
  const toggleSelection = (message: CircleChatMessage) => {
    if (message.demo || message.delivery) return;
    if (rangeStartId) {
      const start = [...messages, ...rangeMessages].find(item => item.id === rangeStartId);
      if (start) {
        void circleChatService.range(circle.id, start.seq, message.seq).then(rows => {
          const ids = [...new Set([...selectedMessageIds, ...rows.map(item => item.id)])];
          if (ids.length > 60) { setSaveNotice('Select 60 messages or fewer.'); return; }
          setRangeMessages(current => [...new Map([...current, ...rows].map(item => [item.id, item])).values()]);
          setSelectedMessageIds(ids);
        }).catch(cause => setSaveNotice(cause instanceof Error ? cause.message : 'Could not select that range.'));
      }
      setRangeStartId(null);
      return;
    }
    setSelectedMessageIds(current => current.includes(message.id) ? current.filter(id => id !== message.id) : current.length < 60 ? [...current, message.id] : current);
  };
  const seenMessageIds = useRef(new Set<string>());
  const latestServerSeq = useRef(0);
  const motionReady = useRef(false);
  useLayoutEffect(() => {
    if (chat.loading) return;

    const arrivals = new Set<string>();
    const previousSeq = latestServerSeq.current;
    for (const message of chat.messages) {
      if (!seenMessageIds.current.has(message.id) &&
          (message.delivery === 'sending' || message.seq > previousSeq)) {
        arrivals.add(message.id);
      }
      seenMessageIds.current.add(message.id);
      if (!message.delivery) latestServerSeq.current = Math.max(latestServerSeq.current, message.seq);
    }

    // The first server snapshot and older history should appear immediately.
    if (!motionReady.current) { motionReady.current = true; return; }
    if (!arrivals.size || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    for (const element of feed.current?.querySelectorAll<HTMLElement>('[data-circle-message-id]') ?? []) {
      if (!arrivals.has(element.dataset.circleMessageId || '')) continue;
      const mine = element.classList.contains('is-mine');
      const animation = element.animate(mine ? [
        { opacity: .68, transform: 'translate3d(14px, 26px, 0) scale(.96)', offset: 0 },
        { opacity: 1, transform: 'translate3d(0, -2px, 0) scale(1.006)', offset: .78 },
        { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)', offset: 1 },
      ] : [
        { opacity: .45, transform: 'translate3d(-10px, 6px, 0)' },
        { opacity: 1, transform: 'translate3d(0, 0, 0)' },
      ], {
        duration: mine ? 380 : 260,
        easing: mine ? 'cubic-bezier(.2,.72,.24,1)' : 'cubic-bezier(.22,.72,.28,1)',
        fill: 'both',
      });
      animation.onfinish = () => animation.cancel();
    }
  }, [chat.loading, chat.messages]);
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') tick(value => value + 1); }, 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const scrollBottom = () => { const el = feed.current; if (el) el.scrollTop = el.scrollHeight; nearBottom.current = true; };
  useLayoutEffect(() => {
    if (nearBottom.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [chat.messages, chat.loading]);
  const beginReply = (message: CircleChatMessage) => {
    if (uploadLock.current || muted) return;
    setReply({ id: message.id, author_name: message.author_name, body: message.body, image_path: message.image_path });
    composerInput.current?.focus({ preventScroll: true });
  };
  const submit = async () => {
    if ((!text.trim() && !photo) || uploadLock.current || muted) return;
    if (reply?.id.startsWith('demo-chat-')) {
      if (photo) { setUploadError('Preview replies support text only.'); return; }
      setPreviewReplies(current => [...current, {
        id: `demo-reply-${crypto.randomUUID()}`, circle_id: circle.id,
        author_id: user.id, author_name: user.name || 'You', body: text.trim(),
        seq: 0, created_at: new Date().toISOString(), source_message_id: null,
        interaction_kind: null, interaction_id: null, status: null, demo: true,
        reply_preview: reply, reply_to_id: null,
      }]);
      setText(''); setReply(null); nearBottom.current = true;
      requestAnimationFrame(scrollBottom);
      return;
    }
    composerInput.current?.focus({ preventScroll: true });
    uploadLock.current = true;
    setUploadError('');
    setUploading(Boolean(photo));
    try {
      const imagePath = photo ? await circleChatService.uploadImage(circle.id, user.id, photo.file) : undefined;
      const storyQuote = storyContext ? `↳ ${storyContext.authorName}'s story${storyContext.caption ? `: ${storyContext.caption}` : ''}\n` : '';
      void chat.send(`${storyQuote}${text}`.slice(0, 2000), undefined, { imagePath, reply: reply ?? undefined });
      setText(''); setPhoto(null); setReply(null); setStoryContext(null);
      nearBottom.current = true;
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Could not upload the photo. Try again.');
    } finally { setUploading(false); uploadLock.current = false; }
  };
  const createPoll = async () => {
    if (!pollQuestion.trim() || !pollOne.trim() || !pollTwo.trim() || creatingPoll || muted) return;
    setCreatingPoll(true); setUploadError('');
    try {
      const response = await fetch('/api/polls', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json', 'x-circle-id': circle.id }, body: JSON.stringify({
        hostKind: 'chat', hostId: crypto.randomUUID(), question: pollQuestion, choiceOne: pollOne, choiceTwo: pollTwo,
        closesAt: new Date(Date.now() + pollHours * 60 * 60 * 1000).toISOString(), idempotencyKey: crypto.randomUUID(),
      }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || 'Could not post poll.');
      setShowPollComposer(false); setPollQuestion(''); setPollOne(''); setPollTwo(''); nearBottom.current = true; await chat.refresh();
    } catch (error) { setUploadError(error instanceof Error ? error.message : 'Could not post poll.'); }
    finally { setCreatingPoll(false); }
  };
  const older = async () => {
    const el = feed.current; const height = el?.scrollHeight || 0; const top = el?.scrollTop || 0;
    // Grouping can remove a sender label at the history boundary. Anchor the
    // visible bubble itself rather than assuming the total height delta matches.
    const anchor = el && Array.from(el.querySelectorAll<HTMLElement>('.chat-bubble'))
      .find(bubble => bubble.getBoundingClientRect().bottom >= el.getBoundingClientRect().top);
    const anchorTop = anchor?.getBoundingClientRect().top;
    nearBottom.current = false;
    await chat.older();
    requestAnimationFrame(() => {
      if (!el) return;
      el.scrollTop = anchor?.isConnected && anchorTop !== undefined
        ? el.scrollTop + anchor.getBoundingClientRect().top - anchorTop
        : top + el.scrollHeight - height;
    });
  };
  const groupEntry = (message?: CircleChatMessage) => message ? { sender: message.author_id, time: message.created_at, standalone: Boolean(message.interaction_kind || message.delivery || message.image_path || message.reply_to_id) } : undefined;
  const dailyCard = !chat.loading && <article className={`chat-daily-activity${showPreview ? ' is-pulse-preview' : ''}`} data-daily-activity={dailyActivity.id}>
    <small>{dailyActivity.category}</small><h2>{dailyActivity.prompt}</h2>
    <p>{dailyParticipantCount ? `${dailyParticipantCount} ${dailyParticipantCount === 1 ? 'friend' : 'friends'} joined today` : 'Be the first to bring it up · Start wherever the conversation takes you.'}</p>
    <div><button type="button" onClick={() => {
      if (dailyActivity.kind === 'photo' || dailyActivity.kind === 'throwback') onCreateDailyPhoto?.();
      else if (dailyActivity.kind === 'prediction' || dailyActivity.kind === 'deal') onCreate(dailyActivity.kind, { id: '', circle_id: circle.id, body: dailyActivity.prompt, author_name: user.name, author_id: user.id, demo: true });
      else { setText(dailyActivity.prompt + ' '); composerInput.current?.focus(); }
    }}>{dailyActivity.action}</button><button type="button" onClick={() => composerInput.current?.focus()}>Discuss in chat</button><button type="button" aria-label="React to today's activity" onClick={() => void chat.send(`❤️ ${dailyActivity.prompt}`)}>♡</button></div>
    {showPreview && <span className="chat-daily-stickmen" aria-hidden="true"><span><StickmanBody label="Mira" avatar="/images/friend-circle-previews/mira.webp" color="#4ade80" statusId="available" compact animate={false} /></span><span><StickmanBody label="Priya" avatar={previewAvatarSrc['demo-priya']} color="#fb7185" statusId="available" compact animate={false} /></span></span>}
  </article>;
  return <section ref={viewport} className={`circle-chat-screen dare-chat chat-viewport${selectionMode ? ' is-selecting-memories' : ''}`} style={{ '--chat-accent': '#d8dde3' } as CSSProperties}>
    <header className={`circle-chat-header${showJailHeader ? ' has-jailed-member' : ''}`}><button className="chat-header-back" aria-label="Back to chats" onClick={onBack}><ArrowLeft size={23} /></button>
      <span className="chat-room-avatar" aria-hidden="true"><Image src="/images/circle/night-friends.webp" alt="" width={96} height={96} sizes="82px" priority /></span>
      <button type="button" className="chat-header-copy chat-header-identity" onClick={onOpenIdentity} disabled={!onOpenIdentity} aria-label={`Open ${circle.name} group info`}><h1>{circle.name}</h1></button>
      {showJailHeader && <button type="button" className={`chat-header-jail${previewJailedMember ? ' is-preview' : ''}`} disabled={!onOpenJail} onClick={() => onOpenJail?.(Boolean(previewJailedMember))} onAnimationIteration={event => { if (event.animationName === 'chat-header-jail-nudge') setJailPleaIndex(index => (index + 1) % jailHeaderPlea.length); }} aria-label={`Open ${headerJailedMember?.name || 'Circle member'} in jail${previewJailedMember ? ' preview' : ''}`} title={`${headerJailedMember?.name || 'A Circle member'}${previewJailedMember ? ' (preview)' : ' is in jail'}`}>
        <span className="chat-header-jail-plea" aria-hidden="true">{jailHeaderPlea[jailPleaIndex]}</span>
        <JailHeaderPortrait photos={jailHeaderPhotos} name={headerJailedMember?.name || 'Jailed member'} />
        <svg className="chat-header-jail-figure" viewBox="0 0 48 54" fill="none" aria-hidden="true"><path d="M24 30v16M24 35 12 42M24 35l12 7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <svg className="chat-header-jail-bars" viewBox="0 0 48 54" fill="none" aria-hidden="true"><path d="M6 7H42M6 48H42" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M6 7V48M42 7V48" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"/><path d="M15 5V50M33 5V50" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round"/></svg>
      </button>}
      {onOpenGroupHub && <button type="button" className="chat-header-hub" onClick={onOpenGroupHub} aria-label="Open group hub calendar and activity" title="Calendar and activity"><CalendarDays size={21} strokeWidth={1.9} /><span className="chat-header-hub-spark" aria-hidden="true">✦</span></button>}
      <button type="button" className="chat-header-more" onClick={() => setHeaderMenuOpen(open => !open)} aria-label="Group options" aria-expanded={headerMenuOpen}><MoreVertical size={22} /></button>
      {headerMenuOpen && <div className="chat-header-menu" role="menu"><button role="menuitem" onClick={() => { setHeaderMenuOpen(false); onOpenIdentity?.(); }}>Group info</button><button role="menuitem" onClick={() => { setHeaderMenuOpen(false); onOpenMembers?.(); }}><UsersRound size={16} /> View members</button><button role="menuitem" onClick={() => { setHeaderMenuOpen(false); onOpenGroupHub?.(); }}><CalendarDays size={16} /> Calendar & activity</button>{onOpenJail && <button role="menuitem" onClick={() => { setHeaderMenuOpen(false); onOpenJail(Boolean(previewJailedMember)); }}>Friendship Jail</button>}</div>}
    </header>
    {darrenEnabled && <p className="darren-chat-disclosure">Darren is on for this Circle. Opt in or out of suggestions from your messages in Circle settings.</p>}
    {chat.error && <div className="chat-error" role="alert">{chat.error}<button onClick={chat.retry}>Retry</button></div>}
    {jailError && <div className="chat-error" role="alert">{jailError}<button onClick={() => setJailError('')}>Dismiss</button></div>}
    <div className="circle-chat-feed" ref={feed} role="log" aria-label="Circle messages" aria-live="polite" aria-relevant="additions" onScroll={() => {
      const el = feed.current; if (!el) return;
      nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 90;
    }}>
      {chat.hasOlder && <button className="chat-load-older" disabled={chat.loadingOlder} onClick={() => void older()}>{chat.loadingOlder ? 'Loading…' : 'Earlier lore'}</button>}
      {chat.loading && <p className="chat-empty">Finding the group chat…</p>}
      {!showPreview && dailyCard}
      {!chat.loading && !previewMessages.length && !chat.error && <div className="chat-empty"><span>{circle.avatar}</span><h2>The lore starts here.</h2><p>Drop a message. Hold it to make a dare,<br />a prediction, a deal. You know the crew.</p></div>}
      {previewMessages.map((message, index) => <div key={message.id} className={message.demo ? 'chat-preview-item' : undefined}>
        {showPreview && index === previewHistory.length && <p className="chat-preview-label">Today in the group</p>}
        {showPreview && message.id === 'demo-chat-daily-notice' && dailyCard}
        <Message message={message} jailCase={jail.cases.find(item => item.id === message.interaction_id)} jailNow={jail.now} onJailVote={jail.vote} userId={user.id} mine={message.author_id === user.id}
        authorAvatar={circle.members.find(member => member.id === message.author_id)?.avatar}
        followedByCard={Boolean(previewMessages[index + 1]?.interaction_kind && previewMessages[index + 1]?.source_message_id === message.id)}
        linkedToPrevious={Boolean(message.interaction_kind && message.source_message_id === previewMessages[index - 1]?.id)}
        sourceMessage={message.source_message_id ? previewMessages.find(item => item.id === message.source_message_id) : undefined}
        joinedBefore={joinsChatGroup(groupEntry(previewMessages[index - 1]), groupEntry(message))}
        joinedAfter={joinsChatGroup(groupEntry(message), groupEntry(previewMessages[index + 1]))}
        selectionMode={selectionMode} selected={selectedMessageIds.includes(message.id)} onToggleSelection={toggleSelection}
        reactions={reactionsByMessage.get(message.id) || NO_REACTIONS} onReact={reactToMessage}
        onCreate={setSource} onOpen={onOpen} onOpenJailPreview={() => onOpenJail?.(true)} onReply={beginReply} onRetry={() => !muted && void chat.send(message.body, message.id, { imagePath: message.image_path ?? undefined, reply: message.reply_preview ?? undefined })} />
        {darren.suggestions[message.id] && !darren.dismissed.includes(message.id) && <DarrenSuggestionInline
          suggestion={darren.suggestions[message.id]}
          claim={darren.pending[message.id] ? {
            id: darren.pending[message.id].id,
            suggestionKey: darren.suggestions[message.id].key,
            status: darren.pending[message.id].status as 'claimed' | 'awaiting_confirmation' | 'accepted' | 'declined' | 'dismissed' | 'expired',
            proposerId: darren.pending[message.id].proposer_id,
            proposerName: circle.members.find(member => member.id === darren.pending[message.id].proposer_id)?.name ?? 'Someone',
            subjectId: darren.pending[message.id].subject_id,
            subjectName: circle.members.find(member => member.id === darren.pending[message.id].subject_id)?.name ?? 'a member',
          } : undefined}
          members={circle.members} currentUserId={user.id} now={jail.now} busy={darren.busyId === message.id} error={darren.error[message.id]}
          showPreference={message.author_id === user.id}
          onCreate={subjectId => void darren.claim(darren.suggestions[message.id], subjectId)}
          onIgnore={() => darren.ignore(message.id)}
          onPreference={() => void darren.muteCategory(darren.suggestions[message.id])}
          onDecision={accept => void darren.respond(darren.suggestions[message.id], accept)}
          onDismissClaim={() => void darren.dismissClaim(darren.suggestions[message.id])} />}
      </div>)}
    </div>
    {selectionMode && <div className="circle-memory-selection" role="toolbar" aria-label="Save selected messages">
      <div><strong>{selectedMessageIds.length} selected</strong><small>{rangeStartId ? 'Tap the last message in the exchange' : 'Tap messages to add or remove them'}</small></div>
      <button type="button" className="circle-memory-range" onClick={() => setRangeStartId(rangeStartId ? null : selectedMessageIds[0])}>{rangeStartId ? 'Stop range' : 'Select range'}</button>
      <button type="button" className="circle-memory-cancel" aria-label="Cancel selection" onClick={() => { setSelectedMessageIds([]); setRangeMessages([]); setRangeStartId(null); }}><X size={20} /></button>
      <button type="button" className="circle-memory-save" disabled={!selectedMessages.length} onClick={() => setSaveSheetOpen(true)}><BookmarkPlus size={18} /> Save</button>
    </div>}
    {saveNotice && <div className="circle-memory-notice" role="status"><Check size={17}/>{saveNotice}<button type="button" onClick={() => setSaveNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}
    {muted && <div className="circle-jail-muted" data-testid="circle-jail-muted" role="status"><LockKeyhole size={19} /><span><strong>You?re in Circle jail</strong><small>You can still read messages. Chat unlocks in {Math.ceil((Date.parse(jail.activeCase!.sentenced_until!) - jail.now) / 60000)} min.</small></span></div>}
    <form className="circle-chat-composer" onSubmit={event => { event.preventDefault(); void submit(); }}>
      {storyContext && <div className="circle-reply-draft circle-story-draft" role="status">
        {storyContext.mediaUrl && <img src={storyContext.mediaUrl} alt="" />}
        <span><strong>Discussing {storyContext.authorName}&apos;s story</strong><span>{storyContext.caption || 'A moment from your Circle'}</span></span>
        <button type="button" aria-label="Remove story context" disabled={uploading} onClick={() => setStoryContext(null)}><X size={18} /></button>
      </div>}
      {reply && <div className="circle-reply-draft" role="status">
        {reply.image_path ? <CircleChatImage path={reply.image_path} alt="Replying to photo" thumbnail /> : <Reply size={19} />}
        <span><strong>Replying to {reply.author_name}</strong><span>{reply.body || 'Photo'}</span></span>
        <button type="button" aria-label="Cancel reply" disabled={uploading} onClick={() => setReply(null)}><X size={18} /></button>
      </div>}
      {photo && <div className="circle-photo-draft">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo.url} alt="Photo ready to send" />
        <span>{uploading ? 'Uploading photo…' : 'Photo ready to send'}</span>
        <button type="button" aria-label="Remove photo" disabled={uploading} onClick={() => setPhoto(null)}><X size={18} /></button>
      </div>}
      {uploadError && <div className="circle-upload-error" role="alert">{uploadError}</div>}
      <input ref={fileInput} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Choose a photo" onChange={event => {
        const file = event.target.files?.[0]; event.target.value = '';
        if (!file || uploadLock.current || muted) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) { setUploadError('Choose a JPG, PNG or WebP photo under 10 MB.'); return; }
        setUploadError(''); setPhoto({ file, url: URL.createObjectURL(file) });
      }} />
      <div className="relative"><button type="button" aria-label="Attachments" disabled={uploading || muted} onClick={() => setShowAttachments(value => !value)}><ImagePlus size={21} /></button>
        {showAttachments && <div className="absolute bottom-12 left-0 z-20 grid w-36 gap-1 rounded-xl border border-white/10 bg-[#18201b] p-1.5 shadow-xl"><button type="button" onClick={() => { setShowAttachments(false); fileInput.current?.click(); }}>Photo</button><button type="button" onClick={() => { setShowAttachments(false); setShowPollComposer(true); }}>Poll</button></div>}
      </div>
      <textarea ref={composerInput} className="chat-compose-input" aria-label="Message your Circle" placeholder="Message your Circle…" value={text} maxLength={2000} rows={1} disabled={muted} readOnly={uploading} onChange={event => setText(event.target.value)} onKeyDown={event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.ctrlKey) { event.preventDefault(); submit(); }
      }} />
      <button aria-label="Send message" disabled={muted || uploading || (!text.trim() && !photo)} type="submit" onPointerDown={event => {
        if (document.activeElement === composerInput.current) event.preventDefault();
      }}><Send size={20} /></button>
      <small>Hold a message. Start something.</small>
    </form>
    {showPollComposer && <div className="fixed inset-0 z-[80] grid place-items-end bg-black/60 p-3" onClick={() => !creatingPoll && setShowPollComposer(false)}><form className="w-full rounded-[24px] bg-[#172019] p-5 text-white" onClick={event => event.stopPropagation()} onSubmit={event => { event.preventDefault(); void createPoll(); }}>
      <small className="font-black tracking-[.14em] text-[#9ff0ba]">CIRCLE POLL</small><h2 className="mt-1 text-xl font-black">Ask the group.</h2>
      <input autoFocus value={pollQuestion} maxLength={240} placeholder="What are we doing?" onChange={event => setPollQuestion(event.target.value)} /><input value={pollOne} maxLength={80} placeholder="First choice" onChange={event => setPollOne(event.target.value)} /><input value={pollTwo} maxLength={80} placeholder="Second choice" onChange={event => setPollTwo(event.target.value)} />
      <div className="mt-3 flex gap-2">{([1,24,168] as const).map(hours => <button className={pollHours === hours ? 'is-selected' : ''} type="button" key={hours} onClick={() => setPollHours(hours)}>{hours === 168 ? '7 days' : `${hours}h`}</button>)}</div><button className="mt-4 w-full rounded-xl bg-[#a5f3c7] py-3 font-black text-[#102016]" disabled={creatingPoll || !pollQuestion.trim() || !pollOne.trim() || !pollTwo.trim()}>{creatingPoll ? 'Posting…' : 'Post Poll'}</button>
    </form></div>}
    {sourceError && <p role="status" className="px-4 py-2 text-sm text-white/70">{sourceError}</p>}
    {chat.sourceHistory && <button className="mx-4 mb-2 rounded-full bg-white/10 px-4 py-3 text-sm font-semibold text-white" onClick={() => { nearBottom.current = true; void chat.latest().catch(() => setSourceError('Could not load recent messages. Try again.')); }}>Back to latest messages</button>}
    {source && <InteractionPicker source={source} onClose={() => setSource(null)}
      onCopy={() => { const body = source.body; setSource(null); void navigator.clipboard.writeText(body).then(() => setSaveNotice('Message copied.')).catch(() => setSaveNotice('Could not copy this message.')); }}
      onSave={() => { const message = messages.find(item => item.id === source.id && !item.demo && !item.delivery); setSource(null); if (message) { setSelectedMessageIds([message.id]); setRangeMessages([]); setRangeStartId(null); } }}
      onReact={emoji => { const message = messages.find(item => item.id === source.id); setSource(null); if (message) reactToMessage(message, emoji); }}
      onReply={() => { const message = messages.find(item => item.id === source.id); setSource(null); if (message) beginReply(message); }} onSelect={kind => {
      setSource(null);
      if (kind !== 'jail') { onCreate(kind, source); return; }
      if (jailCreating.current) return;
      if (jail.activeCase) {
        const member = useCirclesStore.getState().circles.find(c => c.id === circle.id)?.members.find(m => m.id === jail.activeCase!.target_id);
        setJailError((member?.name || 'A Circle member') + ' is already in jail. Wait till they come out.'); return;
      }
      jailCreating.current = true; setJailError('');
      void jail.createFromMessage(source).then(async () => { nearBottom.current = true; await chat.refresh(); scrollBottom(); }).catch(error => setJailError(error instanceof Error ? error.message : 'Could not start the jail vote.')).finally(() => { jailCreating.current = false; });
    }} />}
    {saveSheetOpen && selectedMessages.length > 0 && <SaveConversationSheet circleId={circle.id} userId={user.id} messages={selectedMessages} onClose={() => setSaveSheetOpen(false)} onSaved={destination => { setSaveSheetOpen(false); setSelectedMessageIds([]); setRangeMessages([]); setRangeStartId(null); setSaveNotice(`Saved to ${destination}.`); }} />}
  </section>;
}
