"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";
import { createPortal } from "react-dom";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import { PlayReelEnd } from "@/components/ui/PlayReelEnd";
import {
  CalendarClock,
  Check,
  Gift,
  Handshake,
  Hourglass,
  Laugh,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useCirclesStore } from "@/stores/useCirclesStore";
import {
  type WeekHighlight,
  useWeekHighlightsStore,
} from "@/stores/useWeekHighlightsStore";
import {
  type PredictionPost,
  type PredictionVote,
  type PredictionVerdict,
  type PredictionComment,
  usePredictionStore,
} from "@/stores/usePredictionStore";
import {
  type DealPost,
  type DealResult,
  useDealStore,
} from "@/stores/useDealStore";
import {
  type CustomPost,
  type CustomVote,
  type DramaComment,
  type DramaParticipant,
  type PromisePost,
  type PromiseVote,
  type RumourPost,
  type RumourVote,
  useDramaStore,
} from "@/stores/useDramaStore";
import { loadDramaFeed, subscribeToDramaCards } from "@/stores/dramaBackend";
import { InteractionConfirmation } from "../circles/InteractionConfirmation";
import { PromiseTugFigures } from "../circles/PromiseTugFigures";
import { Avatar } from "../ui/Avatar";
import { TextCardVoteControls } from "../ui/TextCardVoteControls";
import { TextCardHeading, TextCardDeclaration } from "../ui/TextCardHeading";
import { TextCardPhoto } from "../ui/TextCardPhoto";
import { TextCardOptions } from "../ui/TextCardOptions";
import { getPreviewCardSource, getPreviewCardSourceRef } from '@/lib/cardSourcePreviews';
import { apiFetch } from "@/lib/apiClient";
import { PreviewTextCardFlip } from "./PreviewTextCardFlip";
import { CompletedPlayCard } from "./CompletedPlayCard";
import { LinkedPlayPreview, linkedPlaySamples } from "./LinkedPlayPreview";
import { groupChatPlayCards } from "@/lib/groupChatShowcase";
import { getCinematicTextPreviewKind } from "@/lib/textCardPreview";

export type DramaFeedKind =
  | "all"
  | "predictions"
  | "deals"
  | "rumours"
  | "promises"
  | "custom";
export type TextCardLifecycleSection =
  | "upcoming"
  | "needs_result"
  | "completed";
type UploadRequestKind =
  | "prediction"
  | "deal"
  | "rumour"
  | "promise"
  | "custom";

export type TextCardUploadRequest = {
  kind: UploadRequestKind;
  nonce: number;
};

export type PredictionFeedExternalItem = {
  type: "external";
  id: string;
  createdAt: string;
  render: (isActive: boolean, isScrolling: boolean) => ReactNode;
};

type PredictionFeedItem =
  | PredictionFeedExternalItem
  | {
      type: "prediction";
      id: string;
      createdAt: string;
      prediction: PredictionPost;
    }
  | {
      type: "deal";
      id: string;
      createdAt: string;
      deal: DealPost;
    }
  | {
      type: "rumour";
      id: string;
      createdAt: string;
      rumour: RumourPost;
    }
  | {
      type: "promise";
      id: string;
      createdAt: string;
      promise: PromisePost;
    }
  | {
      type: "custom";
      id: string;
      createdAt: string;
      custom: CustomPost;
    };

export function buildWeekHighlight(
  item: Exclude<PredictionFeedItem, PredictionFeedExternalItem>,
  circleId: string,
  happenedAlready: boolean,
): Omit<WeekHighlight, "id" | "addedAt"> {
  const sourceSection = happenedAlready ? "happened" as const : "upcoming" as const;

  if (item.type === "prediction") {
    const subject = item.prediction.subject;
    return {
      circleId,
      sourceId: item.id,
      kind: "prediction",
      statement: item.prediction.text,
      actor: item.prediction.poster,
      action: "predicts about",
      target: {
        id: subject.type === "friend" ? subject.id : undefined,
        name: getSubjectLabel(item.prediction),
        avatar: subject.type === "friend" ? subject.avatar : undefined,
      },
      targetType: subject.type === "friend" ? "person" : "topic",
      sourceSection,
      resolution: item.prediction.verdict === "happened" ? "prediction-happened" : item.prediction.verdict === "didnt" ? "prediction-didnt" : undefined,
    };
  }

  if (item.type === "deal") {
    const subject = item.deal.subject;
    return {
      circleId,
      sourceId: item.id,
      kind: "deal",
      statement: item.deal.event,
      actor: item.deal.creator,
      action: "made a deal with",
      target: {
        id: subject.type === "friend" ? subject.id : undefined,
        name: getDealSubjectLabel(item.deal),
        avatar: subject.type === "friend" ? subject.avatar : undefined,
      },
      targetType: subject.type === "friend" ? "person" : "group",
      sourceSection,
      resolution: item.deal.result === "won" ? "deal-won" : item.deal.result === "lost" ? "deal-lost" : item.deal.result === "progress" ? "deal-progress" : undefined,
    };
  }

  if (item.type === "rumour") {
    return {
      circleId,
      sourceId: item.id,
      kind: "rumour",
      statement: item.rumour.statement,
      actor: item.rumour.poster,
      action: "shared a rumour about",
      target: item.rumour.subject || { name: "the Circle" },
      targetType: item.rumour.subject ? "person" : "group",
      sourceSection,
      resolution: item.rumour.status === "confirmed" ? "rumour-confirmed" : item.rumour.status === "false" ? "rumour-false" : undefined,
    };
  }

  if (item.type === "promise") {
    return {
      circleId,
      sourceId: item.id,
      kind: "promise",
      statement: item.promise.promise,
      actor: item.promise.maker,
      action: "promised",
      target: { id: item.promise.audience === "friend" ? item.promise.targetId : undefined, name: item.promise.targetLabel },
      targetType: item.promise.audience === "friend" ? "person" : "group",
      sourceSection,
      resolution: item.promise.status === "kept" ? "promise-kept" : item.promise.status === "broken" ? "promise-broken" : undefined,
    };
  }

  return {
    circleId,
    sourceId: item.id,
    kind: "custom",
    statement: item.custom.statement,
    actor: item.custom.creator,
    action: "made a card for",
    target: { name: "the Circle" },
    targetType: "group",
    sourceSection,
    resolution: item.custom.closedAt ? "custom-closed" : undefined,
  };
}

function WeekHighlightMenu({
  item,
  happenedAlready,
}: {
  item: Exclude<PredictionFeedItem, PredictionFeedExternalItem>;
  happenedAlready: boolean;
}) {
  const circleId = useCirclesStore((state) => state.activeId);
  const highlights = useWeekHighlightsStore((state) => state.highlights);
  const addHighlight = useWeekHighlightsStore((state) => state.addHighlight);
  const isPreview = item.id.startsWith("local-");
  const isAdded = Boolean(
    circleId && highlights.some((highlight) =>
      highlight.circleId === circleId && highlight.sourceId === item.id),
  );
  return <TextCardOptions items={isPreview || !circleId
    ? [{ label: "Preview card", disabled: true }]
    : [{
      label: isAdded ? "Added to Weekly Highlights" : "Add to Weekly Highlights",
      icon: isAdded ? <Check size={17} /> : <Sparkles size={17} className="text-[#a9df8d]" />,
      disabled: isAdded,
      onSelect: () => addHighlight(buildWeekHighlight(item, circleId, happenedAlready)),
    }]} />;
}

function sortFeedItemsByNewest<T extends { createdAt: string }>(items: T[]) {
  return [...items].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

function isDeadlineReviewItem(item: PredictionFeedItem, now: number) {
  // Truth cards are embedded external cards and custom cards have no outcome
  // lifecycle, so both always stay in Upcoming.
  if (item.type === "external" || item.type === "custom") return false;
  if (item.type === "prediction") {
    return now >= new Date(item.prediction.deadline).getTime();
  }
  if (item.type === "deal") {
    return now >= new Date(item.deal.resolutionDate).getTime();
  }
  if (item.type === "promise") {
    return now >= new Date(item.promise.dueAt).getTime();
  }
  if (item.type === "rumour") {
    const deadlineMs = new Date(item.rumour.deadline).getTime();
    return Number.isFinite(deadlineMs) && now >= deadlineMs;
  }
  return false;
}

function isCompletedItem(item: PredictionFeedItem, now: number) {
  if (item.type === "prediction") return Boolean(item.prediction.verdict);
  // "progress" explicitly remains actionable; only the two final outcomes finish a Deal.
  if (item.type === "deal") {
    return item.deal.result === "won" || item.deal.result === "lost";
  }
  if (item.type === "rumour") {
    return item.rumour.status === "confirmed" || item.rumour.status === "false";
  }
  if (item.type === "promise") {
    return item.promise.status === "kept" || item.promise.status === "broken";
  }
  if (item.type === "custom") return Boolean(item.custom.closedAt);
  return false;
}

function isNeedsResultItem(item: PredictionFeedItem, now: number) {
  return isDeadlineReviewItem(item, now) && !isCompletedItem(item, now);
}

function lifecycleSortTime(item: PredictionFeedItem, section: TextCardLifecycleSection) {
  if (section === "needs_result") {
    if (item.type === "prediction") return new Date(item.prediction.deadline).getTime();
    if (item.type === "deal") return new Date(item.deal.resolutionDate).getTime();
    if (item.type === "rumour") return new Date(item.rumour.deadline).getTime();
    if (item.type === "promise") return new Date(item.promise.dueAt).getTime();
  }

  if (section === "completed") {
    if (item.type === "prediction") return new Date(item.prediction.resolvedAt || item.prediction.createdAt).getTime();
    if (item.type === "deal") return new Date(item.deal.resolvedAt || item.deal.createdAt).getTime();
    if (item.type === "rumour" || item.type === "promise") return new Date(item.createdAt).getTime();
  }

  return new Date(item.createdAt).getTime();
}

function formatElapsedSince(date: string, now: number) {
  const elapsedMs = Math.max(0, now - new Date(date).getTime());
  const elapsedDays = Math.floor(elapsedMs / 86_400_000);
  if (elapsedDays < 1) return "today";
  if (elapsedDays < 30) return `${elapsedDays} day${elapsedDays === 1 ? "" : "s"} ago`;
  const elapsedMonths = Math.floor(elapsedDays / 30);
  return `${elapsedMonths} month${elapsedMonths === 1 ? "" : "s"} ago`;
}

function getDeadlineReviewCopy(item: PredictionFeedItem, now: number) {
  if (item.type === "prediction") {
    return `${item.prediction.poster.name} and ${getSubjectLabel(item.prediction)} made this prediction ${formatElapsedSince(item.prediction.createdAt, now)}. Now what happened?`;
  }
  if (item.type === "deal") {
    return `${item.deal.creator.name} and ${getDealSubjectLabel(item.deal)} made this deal ${formatElapsedSince(item.deal.createdAt, now)}. Now what happened?`;
  }
  if (item.type === "promise") {
    return `${item.promise.maker.name} made this promise to ${item.promise.targetLabel} ${formatElapsedSince(item.promise.createdAt, now)}. Now what happened?`;
  }
  if (item.type === "rumour") {
    return `${item.rumour.poster.name} shared this rumour ${formatElapsedSince(item.rumour.createdAt, now)}. The room has heard the outcome.`;
  }
  return "The deadline has passed. Now what happened?";
}

const DEADLINE_REVIEW_INTRO_KEY = "dare:deadline-review-intro-hidden";

function DeadlineReviewPrompt({
  item,
  now,
  onClose,
  onDontShowAgain,
}: {
  item: PredictionFeedItem;
  now: number;
  onClose: () => void;
  onDontShowAgain: (checked: boolean) => void;
}) {
  return (
    <article className="relative w-full max-w-[440px] overflow-hidden rounded-[24px] border border-[#facc15]/28 bg-[radial-gradient(circle_at_18%_0%,rgba(250,204,21,0.18),transparent_45%),linear-gradient(180deg,rgba(31,25,12,0.98),rgba(7,8,8,0.98))] p-4 shadow-[0_22px_70px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl sm:p-5">
      <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(253,230,138,0.9),transparent)]" />
      <div className="relative flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#facc15]/30 bg-[#facc15]/12 text-[#fde68a]">
          <CalendarClock size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="m-0 text-[11px] font-black uppercase tracking-[0.16em] text-[#fde68a]">
              Outcome reveal
            </p>
            <button type="button" onClick={onClose} className="-mr-1 -mt-1 flex h-7 w-7 items-center justify-center rounded-full text-white/45 hover:bg-white/10 hover:text-white" aria-label="Close outcome explanation">
              <X size={15} />
            </button>
          </div>
          <p className="m-0 mt-1 text-[14px] font-black leading-tight text-white">
            This is where the outcome is revealed
          </p>
          <p className="m-0 mt-1.5 text-[12px] font-bold leading-snug text-white/58">
            {getDeadlineReviewCopy(item, now)} Review the card, then vote on what actually happened.
          </p>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-[11px] font-black text-white/55">
            <input type="checkbox" onChange={(event) => onDontShowAgain(event.target.checked)} className="h-4 w-4 accent-[#facc15]" />
            Don’t show next time
          </label>
        </div>
      </div>
    </article>
  );
}

const uploadCopy: Record<
  UploadRequestKind,
  { title: string; done: string; tone: string }
> = {
  prediction: {
    title: "Posting prediction",
    done: "Prediction posted",
    tone: "#4ade80",
  },
  deal: {
    title: "Posting deal",
    done: "Deal posted",
    tone: "#4ade80",
  },
  rumour: {
    title: "Posting rumour",
    done: "Rumour posted",
    tone: "#fb7185",
  },
  promise: {
    title: "Posting promise",
    done: "Promise posted",
    tone: "#38bdf8",
  },
  custom: {
    title: "Posting custom card",
    done: "Custom card posted",
    tone: "#2dd4bf",
  },
};

function mixFeedTypesEvenly(
  groups: Array<{ type: string; items: PredictionFeedItem[] }>,
) {
  const queues = groups
    .map((group) => ({
      type: group.type,
      items: sortFeedItemsByNewest(group.items),
    }))
    .filter((group) => group.items.length > 0);
  const mixed: PredictionFeedItem[] = [];

  while (queues.some((queue) => queue.items.length > 0)) {
    const activeQueues = queues
      .filter((queue) => queue.items.length > 0)
      .sort(
        (a, b) =>
          new Date(b.items[0]?.createdAt || 0).getTime() -
          new Date(a.items[0]?.createdAt || 0).getTime(),
      );

    if (activeQueues.length === 1) {
      mixed.push(...activeQueues[0].items.splice(0));
      break;
    }

    const lastType = mixed[mixed.length - 1]?.type;
    if (lastType && activeQueues[0]?.type === lastType) {
      activeQueues.push(activeQueues.shift()!);
    }

    activeQueues.forEach((queue) => {
      const nextItem = queue.items.shift();
      if (nextItem) mixed.push(nextItem);
    });
  }

  return mixed;
}

function getSubjectLabel(prediction: PredictionPost) {
  if (prediction.subject.type === "friend") return prediction.subject.name;
  if (prediction.subject.type === "event") return prediction.subject.name;
  return "the whole group";
}

function getDealSubjectLabel(deal: DealPost) {
  if (deal.subject.type === "friend") return deal.subject.name;
  if (deal.subject.type === "event") return deal.subject.name;
  return deal.scope === "crew" ? "the crew" : "the group";
}

function getCurrentParticipant(
  user: ReturnType<typeof useAuthStore.getState>["user"],
) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.displayName || user.username || "You",
    username: user.username,
    avatar: user.avatar || "",
  };
}

function usePreviewCardVotes<V extends string>(
  id: string,
  savedVotes: Record<string, V>,
  savedVoters: Record<string, DramaParticipant>,
  participant: DramaParticipant | null,
) {
  const isPreview = process.env.NODE_ENV === "development" && id.startsWith("local-");
  const [previewVote, setPreviewVote] = useState<V | null>(null);
  const votes = isPreview && previewVote && participant
    ? { ...savedVotes, [participant.id]: previewVote }
    : savedVotes;
  const voters = isPreview && previewVote && participant
    ? { ...savedVoters, [participant.id]: participant }
    : savedVoters;
  return { isPreview, votes, voters, setPreviewVote };
}

const isPredictionPreview = (id: string) => id === 'local-prediction-card-preview';
const isDealPreview = (id: string) => id === 'local-deal-card-preview' || id === 'local-deal-source-preview' || id === groupChatPlayCards.deal.playId;

function PredictionAvatarStack({
  prediction,
  side,
}: {
  prediction: PredictionPost;
  side: "happens" | "wont";
}) {
  const voters = Object.entries(prediction.votes)
    .filter(([, vote]) => vote === side)
    .map(([id]) => prediction.voters[id])
    .filter(Boolean)
    .slice(0, 4);

  return (
    <div className="flex min-h-7 items-center">
      {voters.length === 0 ? (
        <span className="text-[11px] font-bold text-white/24">No one yet</span>
      ) : (
        voters.map((voter, index) => (
          <Avatar
            key={voter.id}
            src={voter.avatar}
            alt={voter.name}
            size={28}
            fallbackText={voter.name.charAt(0)}
            userId={voter.id}
            username={voter.username}
            disableRealtime
            className="-ml-2 first:ml-0 ring-2 ring-[#070907]"
            style={{
              opacity: prediction.verdict
                ? prediction.votes[voter.id] === side
                  ? 1
                  : 0.55
                : 1,
              transform:
                prediction.verdict &&
                ((prediction.verdict === "happened" && side === "happens") ||
                  (prediction.verdict === "didnt" && side === "wont"))
                  ? "translateY(-2px)"
                  : undefined,
            }}
          />
        ))
      )}
    </div>
  );
}

function VoterRail({
  voters,
  total,
  votes,
  options,
  viewerVote,
  resultsAvailable = false,
  colors,
  openRequestKey = 0,
}: {
  voters: Array<{
    id: string;
    name: string;
    avatar?: string;
    username?: string;
  }>;
  total: number;
  votes: Record<string, string>;
  options: Record<string, string>;
  viewerVote?: string;
  resultsAvailable?: boolean;
  colors: { primary: string; secondary: string };
  openRequestKey?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);
  useEffect(() => {
    if (openRequestKey > 0) setIsOpen(true);
  }, [openRequestKey]);
  const optionEntries = Object.entries(options);
  const [activeOption, setActiveOption] = useState(optionEntries[0]?.[0] || "");
  const voteGroups = Object.entries(options)
    .map(([value, label]) => ({
      value,
      label,
      voters: voters.filter((voter) => votes[voter.id] === value),
    }))
    .filter((group) => group.voters.length > 0);
  const activeGroup = voteGroups.find((group) => group.value === activeOption);
  const activeCount = activeGroup?.voters.length || 0;
  const activePct = total ? Math.round((activeCount / total) * 100) : 0;
  return (
    <>
      {isOpen
        ? createPortal(
            (
        <div
          className={`fixed inset-0 z-[10000] flex items-end justify-center bg-black/25 px-0 backdrop-blur-[2px] sm:px-0 ${
            viewerVote
              ? "pb-0"
              : "pb-[calc(var(--safe-area-bottom)+24px)]"
          }`}
        >
          <button
            type="button"
            className="absolute inset-0 cursor-default"
            onClick={() => setIsOpen(false)}
            aria-label="Close voters"
          />
          {viewerVote || resultsAvailable ? (
            <div
              className="voter-results-pop relative z-[1] flex h-[68vh] max-h-[620px] w-full max-w-[520px] flex-col overflow-hidden rounded-[28px_28px_0_0] border border-white/12 bg-[#121315] shadow-[0_-8px_40px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-white/20" />
              <div className="shrink-0 border-b border-white/8 px-5 pb-5 pt-4 sm:px-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="m-0 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-white">
                    Who picked what?
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    aria-label="Close voters"
                  >
                    <X size={18} />
                  </button>
                </div>
                <div className="mt-5 flex items-start justify-between gap-3">
                  <span
                    className="min-w-0 flex-1 break-words text-[18px] font-extrabold leading-snug"
                    style={{ color: colors.primary }}
                  >
                    {activePct}% {options[activeOption] || "Selected"}
                  </span>
                  <span className="shrink-0 pt-1 text-[13px] font-semibold text-white/55">
                    {activeCount} {activeCount === 1 ? "vote" : "votes"}
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-[width] duration-500"
                    style={{
                      width: `${activePct}%`,
                      backgroundColor: colors.primary,
                    }}
                  />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  {optionEntries.map(([value, label], index) => {
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setActiveOption(value)}
                        aria-pressed={activeOption === value}
                        className={`min-h-12 min-w-0 rounded-[14px] border px-3 py-2.5 text-[14px] font-bold leading-tight break-words transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                          activeOption === value
                            ? "border-white/30 text-white"
                            : "border-white/8 bg-white/[0.04] text-white/65"
                        }`}
                        style={
                          activeOption === value
                            ? {
                                borderColor:
                                  index % 2 === 0
                                    ? `${colors.primary}99`
                                    : `${colors.secondary}99`,
                                background:
                                  index % 2 === 0
                                    ? `${colors.primary}24`
                                    : `${colors.secondary}24`,
                                color:
                                  index % 2 === 0
                                    ? colors.primary
                                    : colors.secondary,
                              }
                            : undefined
                        }
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
                {activeGroup?.voters.length ? (
                  <div className="space-y-3">
                    {activeGroup.voters.map((voter) => (
                        <div
                          key={voter.id}
                          className="flex min-h-14 items-center gap-3 py-1"
                        >
                          <Avatar
                            src={voter.avatar || ""}
                            alt={voter.name}
                            size={40}
                            fallbackText={voter.name.charAt(0)}
                            userId={voter.id}
                            username={voter.username}
                            disableRealtime
                          />
                          <div className="min-w-0 flex-1">
                            <p className="m-0 truncate text-[16px] font-semibold leading-tight text-white">
                              {voter.name}
                            </p>
                          </div>
                          <span
                            className="max-w-[40%] break-words text-right text-[13px] font-semibold leading-tight"
                            style={{ color: colors.primary }}
                          >
                            {activeGroup.label}
                          </span>
                        </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex min-h-[140px] items-center justify-center text-center">
                    <p className="m-0 text-[14px] font-medium text-white/45">
                      Nobody picked this side yet.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div
              className="voter-first-pop relative z-[1] w-[min(340px,calc(100vw-32px))] rounded-[24px] border border-white/12 bg-[#121315] px-5 py-5 text-left shadow-[0_22px_65px_rgba(0,0,0,0.54),inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              <div
                className="mb-2 h-1 w-12 rounded-full"
                style={{
                  backgroundColor: colors.primary,
                }}
              />
              <p className="m-0 text-[17px] font-bold leading-snug text-white">
                Vote first to see the results
              </p>
              <p className="m-0 mt-2 text-[13px] leading-snug text-white/55">
                Cast your take, then unlock the tea from the crew.
              </p>
            </div>
          )}
        </div>
            ),
            document.body,
          )
        : null}
    </>
  );
}

function getDramaPct<T extends string>(votes: Record<string, T>, option: T) {
  const values = Object.values(votes);
  if (values.length === 0) return 50;
  return Math.round(
    (values.filter((value) => value === option).length / values.length) * 100,
  );
}

const RESULT_REVEAL_SECONDS = 10;

function useResultRevealCountdown(shouldDelay: boolean) {
  const [revealAt, setRevealAt] = useState(() =>
    shouldDelay ? Date.now() + RESULT_REVEAL_SECONDS * 1000 : 0,
  );
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!shouldDelay) {
      setRevealAt(0);
      setNow(Date.now());
      return;
    }
    const nextRevealAt = Date.now() + RESULT_REVEAL_SECONDS * 1000;
    setRevealAt(nextRevealAt);
    setNow(Date.now());
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= nextRevealAt) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [shouldDelay]);

  const seconds = shouldDelay && revealAt
    ? Math.max(0, Math.ceil((revealAt - now) / 1000))
    : 0;
  return { isRevealed: !shouldDelay || seconds === 0, seconds };
}

function ResultRevealCountdown({ accent, seconds }: { accent: string; seconds: number }) {
  return (
    <div className="flex min-h-[92px] flex-col items-center justify-center rounded-[20px] border border-white/10 bg-black/20 px-4 py-3 text-center">
      <span className="text-[10px] font-black uppercase tracking-[0.16em] text-white/42">
        What happened will be revealed in
      </span>
      <span className="mt-1 text-[34px] font-black leading-none tabular-nums" style={{ color: accent }}>
        {seconds}
      </span>
    </div>
  );
}

export function RumourCard({ rumour, isHappenedAlready = false }: { rumour: RumourPost; isHappenedAlready?: boolean }) {
  const { user } = useAuthStore();
  const voteRumour = useDramaStore((state) => state.voteRumour);
  const removeVoteRumour = useDramaStore((state) => state.removeVoteRumour);
  const resolveRumour = useDramaStore((state) => state.resolveRumour);
  const participant = getCurrentParticipant(user);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [voterOpenRequestKey, setVoterOpenRequestKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const preview = usePreviewCardVotes(rumour.id, rumour.votes, rumour.voters, participant);
  const believePct = getDramaPct(preview.votes, "believe");
  const capPct = 100 - believePct;
  const totalVotes = Object.keys(preview.votes).length;
  const voters = Object.keys(preview.votes)
    .map((id) => preview.voters[id])
    .filter(Boolean);
  const userVote = participant ? preview.votes[participant.id] : undefined;
  const isPoster = participant?.id === rumour.poster.id;
  const isSubject = Boolean(
    participant && rumour.subject && participant.id === rumour.subject.id,
  );
  const isInvolved = isPoster || isSubject;
  const isDue = now >= new Date(rumour.deadline).getTime();
  const isResolved = rumour.status !== "open";
  const shouldDelayResultReveal = isHappenedAlready && isDue && !isInvolved;
  const { isRevealed: resultRevealReady, seconds: resultRevealSeconds } =
    useResultRevealCountdown(shouldDelayResultReveal);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const handleVote = (vote: RumourVote) => {
    if (!participant || rumour.status !== "open") return;
    if (preview.isPreview) { preview.setPreviewVote(vote); return; }
    voteRumour(rumour.id, participant as DramaParticipant, vote);
  };

  return (
    <article data-text-card-kind="rumour" data-cinematic-text-preview={getCinematicTextPreviewKind(rumour.id, rumour.photoUrl, "rumour")} className="pop-prediction-card drama-card drama-card--rumour relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[30px] border border-[#fb7185]/18 bg-[#05070a] p-4 shadow-[0_30px_90px_rgba(0,0,0,0.58),0_0_55px_rgba(251,113,133,0.1),inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-5 md:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(251,113,133,0.12),transparent_26%),radial-gradient(circle_at_90%_4%,rgba(255,255,255,0.05),transparent_30%),linear-gradient(180deg,rgba(12,14,16,0.98),rgba(3,4,6,1))]" />
      <div className="relative drama-card-inner flex min-h-0 flex-1 flex-col overflow-hidden">
        <TextCardHeading source={rumour.sourceRef} cardId={rumour.id} author={rumour.poster} category="Rumour" action="heard a" accent="#fb7185" createdAt={rumour.createdAt} deadline={rumour.status === "open" ? rumour.deadline : undefined} now={now}
          optionsMenu={<WeekHighlightMenu item={{ type: "rumour", id: rumour.id, createdAt: rumour.createdAt, rumour }} happenedAlready={isHappenedAlready} />} />
        <TextCardDeclaration text={rumour.statement} accent="#fb7185" media={Boolean(rumour.photoUrl)} fixedPlayLayout={!rumour.photoUrl} preview={preview.isPreview} cinematic={Boolean(getCinematicTextPreviewKind(rumour.id, rumour.photoUrl, "rumour"))} />
        <TextCardPhoto url={rumour.photoUrl} alt="Photo with rumour" />

        <div className="play-card-vote-summary drama-stats-panel mb-3 overflow-hidden rounded-[26px] border border-white/8 bg-black/24 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]" style={isHappenedAlready ? { paddingTop: "18px", paddingBottom: "18px" } : undefined}>
          {shouldDelayResultReveal && !resultRevealReady ? (
            <ResultRevealCountdown accent="#fb7185" seconds={resultRevealSeconds} />
          ) : <>
          <div className="promise-tug-stage">
          <PromiseTugFigures
            voters={voters}
            votes={Object.fromEntries(Object.entries(preview.votes).map(([id, choice]) => [id, choice === "believe" ? "keep" : "break"]))}
            reveal={isHappenedAlready && resultRevealReady}
            active={preview.isPreview || (!isDue && !isResolved)}
            colors={["#fb7185", "#ffe4e6"]}
          />
          <div className="promise-tug-rope mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/8 bg-white/[0.07] p-0.5">
            <div
              className="min-w-[8%] rounded-full bg-[#fb7185]"
              style={{
                flexGrow: believePct,
                minWidth: isDue && totalVotes > 0 && believePct === 0 ? 0 : "8%",
                display: isDue && totalVotes > 0 && believePct === 0 ? "none" : undefined,
                opacity: isResolved
                  ? rumour.status === "confirmed" ? 1 : 0.46
                  : totalVotes ? 1 : 0.42,
              }}
            />
            <div
              className="min-w-[8%] rounded-full bg-[linear-gradient(90deg,#fecdd3,#fff1f2)]"
              style={{
                flexGrow: capPct,
                minWidth: isDue && totalVotes > 0 && capPct === 0 ? 0 : "8%",
                display: isDue && totalVotes > 0 && capPct === 0 ? "none" : undefined,
                opacity: isResolved
                  ? rumour.status === "false" ? 1 : 0.46
                  : totalVotes ? 1 : 0.8,
              }}
            />
          </div>
          </div>
          <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.1em]">
            <span className="text-[#fb7185]">
              {believePct}%
            </span>
            <span className="text-right text-[#ffe4e6]">
              {capPct}%
            </span>
          </div>
          </>}
        </div>

        {!shouldDelayResultReveal || resultRevealReady ? <VoterRail
          openRequestKey={voterOpenRequestKey}
          voters={voters}
          total={totalVotes}
          votes={preview.votes}
          options={{
            believe: isDue ? "Believed it" : "Believe",
            cap: isDue ? "Called cap" : "Call cap",
          }}
          viewerVote={userVote}
          resultsAvailable={isHappenedAlready}
          colors={{ primary: "#fb7185", secondary: "#fda4af" }}
        /> : null}
        {shouldDelayResultReveal && !resultRevealReady ? null : rumour.status === "open" && isInvolved && isDue ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void resolveRumour(rumour.id, "confirmed")}
              className="prediction-pressable min-h-14 rounded-[18px] border border-[#4ade80]/25 bg-[#4ade80]/12 px-3 text-[12px] font-black text-[#86efac]"
            >
              CONFIRM TRUE
            </button>
            <button
              type="button"
              onClick={() => void resolveRumour(rumour.id, "false")}
              className="prediction-pressable min-h-14 rounded-[18px] border border-[#fb7185]/24 bg-[#fb7185]/10 px-3 text-[12px] font-black text-[#fda4af]"
            >
              CALL IT FALSE
            </button>
          </div>
        ) : rumour.status === "open" && isDue ? (
          <div className="flex min-h-14 items-center justify-center rounded-[18px] border border-[#fb7185]/14 bg-[#fb7185]/[0.045] px-4 text-center text-[11px] font-black uppercase tracking-[0.1em] text-[#ffd0db]/55">
            Waiting for {rumour.poster.name}
            {rumour.subject ? ` or ${rumour.subject.name}` : ""} to confirm the rumour
          </div>
        ) : rumour.status === "open" ? <TextCardVoteControls
          selectedVote={userVote}
          onCommit={(vote) => handleVote(vote as RumourVote)}
          onShowVoters={() => setVoterOpenRequestKey((current) => current + 1)}
          onUndo={() => participant && (preview.isPreview ? preview.setPreviewVote(null) : removeVoteRumour(rumour.id, participant.id))}
          options={[
            {
              value: "believe",
              label: "BELIEVE IT",
              baseClass: "drama-action-btn drama-action-btn--positive border-[#fb7185]/22 bg-[#fb7185]/10 text-[#fda4af]",
              selectedClass: "drama-action-btn drama-action-btn--positive border-[#fb7185]/38 bg-[linear-gradient(135deg,#fb7185,#4ade80)] text-[#031014]",
            },
            {
              value: "cap",
              label: "CALL CAP",
              baseClass: "border-[#ffe4e6]/40 bg-[#ffe4e6]/14 text-[#ffe4e6]",
              selectedClass: "border-[#fff1f2]/60 bg-[linear-gradient(135deg,#fecdd3,#fff1f2)] text-[#32141c]",
            },
          ]}
        /> : (
          <div className="rounded-[18px] border border-white/8 bg-white/[0.04] px-4 py-3 text-center text-[12px] font-black uppercase tracking-[0.12em] text-white/65">
            {rumour.status === "confirmed" ? "Confirmed true" : "Confirmed false"}
          </div>
        )}
      </div>
      {isCommentsOpen ? (
        <DramaCommentsModal
          postId={rumour.id}
          kind="rumour"
          title="Rumour replies"
          context={rumour.statement}
          comments={rumour.comments}
          accent="#fb7185"
          participant={participant}
          onClose={() => setIsCommentsOpen(false)}
        />
      ) : null}
    </article>
  );
}

export function PromiseCard({ promise, isHappenedAlready = false }: { promise: PromisePost; isHappenedAlready?: boolean }) {
  const { user } = useAuthStore();
  const votePromise = useDramaStore((state) => state.votePromise);
  const removeVotePromise = useDramaStore((state) => state.removeVotePromise);
  const resolvePromise = useDramaStore((state) => state.resolvePromise);
  const participant = getCurrentParticipant(user);
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [voterOpenRequestKey, setVoterOpenRequestKey] = useState(0);
  const preview = usePreviewCardVotes(promise.id, promise.votes, promise.voters, participant);
  const keepPct = getDramaPct(preview.votes, "keep");
  const breakPct = 100 - keepPct;
  const totalVotes = Object.keys(preview.votes).length;
  const voters = Object.keys(preview.votes)
    .map((id) => preview.voters[id])
    .filter(Boolean);
  const userVote = participant ? preview.votes[participant.id] : undefined;
  const isMaker = participant?.id === promise.maker.id;
  const isDue = Date.now() >= new Date(promise.dueAt).getTime();
  const isResolved = promise.status !== "open";
  const shouldDelayResultReveal = isHappenedAlready && isDue && !isMaker;
  const { isRevealed: resultRevealReady, seconds: resultRevealSeconds } =
    useResultRevealCountdown(shouldDelayResultReveal);
  const handleVote = (vote: PromiseVote) => {
    if (!participant || promise.status !== "open") return;
    if (preview.isPreview) { preview.setPreviewVote(vote); return; }
    votePromise(promise.id, participant as DramaParticipant, vote);
  };

  return (
    <article data-text-card-kind="promise" data-cinematic-text-preview={getCinematicTextPreviewKind(promise.id, promise.photoUrl, "promise")} className="pop-prediction-card drama-card drama-card--promise relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[30px] border border-[#b8a2f4]/16 bg-[linear-gradient(180deg,#111214,#050607)] p-4 shadow-[0_30px_90px_rgba(0,0,0,0.56),0_0_42px_rgba(250,204,21,0.045),inset_0_1px_0_rgba(255,255,255,0.07)] sm:p-5 md:p-6">

      <InteractionConfirmation postId={promise.id} confirmations={promise.confirmations} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-8%,rgba(250,204,21,0.1),transparent_30%),radial-gradient(circle_at_96%_12%,rgba(255,255,255,0.045),transparent_30%)]" />
      <div className="relative drama-card-inner flex min-h-0 flex-1 flex-col overflow-hidden">
        <TextCardHeading source={promise.sourceRef} cardId={promise.id} author={promise.maker} category="Promise" action="made a" accent="#c4b5fd" createdAt={promise.createdAt} deadline={!isResolved ? promise.dueAt : undefined}
          optionsMenu={<WeekHighlightMenu item={{ type: "promise", id: promise.id, createdAt: promise.createdAt, promise }} happenedAlready={isHappenedAlready} />} />
        <TextCardDeclaration text={promise.promise} accent="#c4b5fd" media={Boolean(promise.photoUrl)} fixedPlayLayout={!promise.photoUrl} preview={preview.isPreview} cinematic={Boolean(getCinematicTextPreviewKind(promise.id, promise.photoUrl, "promise"))} />
        <TextCardPhoto url={promise.photoUrl} alt="Photo with promise" />

        <div className="play-card-vote-summary drama-stats-panel mb-3 overflow-hidden rounded-[26px] border border-white/8 bg-black/24 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]" style={isHappenedAlready ? { paddingTop: "18px", paddingBottom: "18px" } : undefined}>
          {shouldDelayResultReveal && !resultRevealReady ? (
            <ResultRevealCountdown accent="#b8a2f4" seconds={resultRevealSeconds} />
          ) : <>
          <div className="promise-tug-stage">
          <PromiseTugFigures voters={voters} votes={preview.votes} reveal={isHappenedAlready && resultRevealReady} active={preview.isPreview || (!isDue && !isResolved)} />
          <div className="promise-tug-rope mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/8 bg-white/[0.07] p-0.5">
            <div
              className="min-w-[8%] rounded-full bg-[linear-gradient(90deg,#b8a2f4,#ddd0ff)]"
              style={{
                flexGrow: keepPct,
                minWidth: isDue && totalVotes > 0 && keepPct === 0 ? 0 : "8%",
                display: isDue && totalVotes > 0 && keepPct === 0 ? "none" : undefined,
                opacity: isResolved
                  ? promise.status === "kept" ? 1 : 0.46
                  : totalVotes ? 1 : 0.42,
              }}
            />
            <div
              className="min-w-[8%] rounded-full bg-[linear-gradient(90deg,#30283f,#4d405f)]"
              style={{
                flexGrow: breakPct,
                minWidth: isDue && totalVotes > 0 && breakPct === 0 ? 0 : "8%",
                display: isDue && totalVotes > 0 && breakPct === 0 ? "none" : undefined,
                opacity: isResolved
                  ? promise.status === "broken" ? 1 : 0.46
                  : totalVotes ? 1 : 0.42,
              }}
            />
          </div>
          </div>
          <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.1em]">
            <span className="text-[#ddd0ff]">
              {keepPct}%
            </span>
            <span className="text-right text-[#ac9dc9]">
              {breakPct}%
            </span>
          </div>
          </>}
        </div>

        {!shouldDelayResultReveal || resultRevealReady ? <VoterRail
          openRequestKey={voterOpenRequestKey}
          voters={voters}
          total={totalVotes}
          votes={preview.votes}
          options={{
            keep: isDue ? "Expected kept" : "Will keep",
            break: isDue ? "Expected broken" : "Will break",
          }}
          viewerVote={userVote}
          resultsAvailable={isHappenedAlready}
          colors={{ primary: "#b8a2f4", secondary: "#ac9dc9" }}
        /> : null}
        {shouldDelayResultReveal && !resultRevealReady ? null : promise.status === "open" && isMaker && isDue && !(promise.confirmations || []).some(item => item.status !== "accepted") ? (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void resolvePromise(promise.id, "kept")}
              className="prediction-pressable min-h-14 rounded-[18px] border border-[#b8a2f4]/25 bg-[#b8a2f4]/12 px-3 text-[12px] font-black text-[#ddd0ff]"
            >
              PROMISE KEPT
            </button>
            <button
              type="button"
              onClick={() => void resolvePromise(promise.id, "broken")}
              className="prediction-pressable min-h-14 rounded-[18px] border border-[#ac9dc9]/24 bg-[#ac9dc9]/10 px-3 text-[12px] font-black text-[#c8bade]"
            >
              BROKE IT
            </button>
          </div>
        ) : promise.status === "open" && isDue ? (
          <div className="flex min-h-14 items-center justify-center rounded-[18px] border border-[#b8a2f4]/14 bg-[#b8a2f4]/[0.045] px-4 text-center text-[11px] font-black uppercase tracking-[0.1em] text-[#ddd0ff]/55">
            Waiting for {promise.maker.name} to confirm the promise
          </div>
        ) : promise.status === "open" ? <TextCardVoteControls
          selectedVote={userVote}
          onCommit={(vote) => handleVote(vote as PromiseVote)}
          onShowVoters={() => setVoterOpenRequestKey((current) => current + 1)}
          onUndo={() => participant && (preview.isPreview ? preview.setPreviewVote(null) : removeVotePromise(promise.id, participant.id))}
          options={[
            {
              value: "keep",
              label: "WILL KEEP",
              baseClass: "drama-action-btn drama-action-btn--positive border-[#b8a2f4]/30 bg-[#b8a2f4]/10 text-[#ddd0ff]",
              selectedClass: "drama-action-btn drama-action-btn--positive border-[#b8a2f4] bg-[#b8a2f4] text-[#140e20]",
            },
            {
              value: "break",
              label: "WILL BREAK",
              baseClass: "drama-action-btn drama-action-btn--negative border-[#ac9dc9]/26 bg-[#ac9dc9]/10 text-[#c8bade]",
              selectedClass: "drama-action-btn drama-action-btn--negative border-[#ac9dc9] bg-[#ac9dc9] text-[#1a1423]",
            },
          ]}
        /> : (
          <div className="rounded-[18px] border border-white/8 bg-white/[0.04] px-4 py-3 text-center text-[12px] font-black uppercase tracking-[0.12em] text-white/65">
            {promise.status === "kept" ? "Promise kept" : "Promise broken"}
          </div>
        )}
      </div>
      {isCommentsOpen ? (
        <DramaCommentsModal
          postId={promise.id}
          kind="promise"
          title="Promise replies"
          context={promise.promise}
          comments={promise.comments}
          accent="#b8a2f4"
          participant={participant}
          onClose={() => setIsCommentsOpen(false)}
        />
      ) : null}
    </article>
  );
}

export function CustomCard({ custom }: { custom: CustomPost }) {
  const { user } = useAuthStore();
  const voteCustom = useDramaStore((state) => state.voteCustom);
  const removeVoteCustom = useDramaStore((state) => state.removeVoteCustom);
  const participant = getCurrentParticipant(user);
  const preview = usePreviewCardVotes(custom.id, custom.votes, custom.voters, participant);
  const choiceOnePct = getDramaPct(preview.votes, "choiceOne");
  const choiceTwoPct = 100 - choiceOnePct;
  const totalVotes = Object.keys(preview.votes).length;
  const voters = Object.keys(preview.votes)
    .map((id) => preview.voters[id])
    .filter(Boolean);
  const userVote = participant ? preview.votes[participant.id] : undefined;
  const [isClosing, setIsClosing] = useState(false);
  const [voterOpenRequestKey, setVoterOpenRequestKey] = useState(0);
  const [closed, setClosed] = useState(Boolean(custom.closedAt) || (Boolean(custom.closesAt) && Date.parse(custom.closesAt!) <= Date.now()));
  const canClose = Boolean(user?.id && custom.creator.id === user.id && !closed);

  const handleVote = (vote: CustomVote) => {
    if (!participant || closed) return;
    if (preview.isPreview) { preview.setPreviewVote(vote); return; }
    voteCustom(custom.id, participant as DramaParticipant, vote);
  };
  const closeCustom = async () => {
    if (!canClose || isClosing) return;
    setIsClosing(true);
    try {
      await apiFetch(`/api/drama/${encodeURIComponent(custom.id)}/update`, { method: "POST", body: JSON.stringify({ action: "close" }) });
      setClosed(true);
    } finally {
      setIsClosing(false);
    }
  };

  return (
    <article data-text-card-kind="custom" data-cinematic-text-preview={getCinematicTextPreviewKind(custom.id, custom.photoUrl, "custom")} className="pop-prediction-card drama-card drama-card--custom relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[30px] border border-white/10 bg-[#050607] p-4 shadow-[0_30px_90px_rgba(0,0,0,0.58),0_0_58px_rgba(250,204,21,0.1),inset_0_1px_0_rgba(255,255,255,0.07)] sm:p-5 md:p-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_8%,rgba(250,204,21,0.11),transparent_28%),radial-gradient(circle_at_88%_18%,rgba(255,255,255,0.05),transparent_26%),linear-gradient(180deg,rgba(12,14,15,0.98),rgba(3,4,5,1))]" />
      <div className="relative drama-card-inner flex min-h-0 flex-1 flex-col overflow-hidden">
        <TextCardHeading source={custom.sourceRef} cardId={custom.id} author={custom.creator} category="Custom" action="created a" accent="#facc15" createdAt={custom.createdAt} deadline={!closed ? custom.closesAt : undefined}
          optionsMenu={<div className="flex items-center gap-1">{canClose ? <button type="button" onClick={() => void closeCustom()} disabled={isClosing} aria-label={isClosing ? "Closing voting" : "Close voting"} className="grid h-10 w-10 place-items-center rounded-full border border-[#facc15]/25 bg-[#facc15]/10 text-[#facc15] transition active:scale-95 disabled:opacity-45"><Check size={17} /></button> : null}<WeekHighlightMenu item={{ type: "custom", id: custom.id, createdAt: custom.createdAt, custom }} happenedAlready={false} /></div>} />
        <TextCardDeclaration text={custom.statement} accent="#facc15" media={Boolean(custom.photoUrl)} fixedPlayLayout={!custom.photoUrl} preview={preview.isPreview} cinematic={Boolean(getCinematicTextPreviewKind(custom.id, custom.photoUrl, "custom"))} />
        <TextCardPhoto url={custom.photoUrl} alt="Photo with custom card" />

        <div className="play-card-vote-summary mb-4 border-t border-white/10 pt-3">
          <div className="promise-tug-stage">
            <PromiseTugFigures
              voters={voters}
              votes={Object.fromEntries(Object.entries(preview.votes).map(([id, choice]) => [id, choice === "choiceOne" ? "keep" : "break"]))}
              reveal={closed}
              active={preview.isPreview || !closed}
              colors={["#facc15", "#b8a255"]}
            />
            <div className="promise-tug-rope mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/10 bg-white/[0.07] p-0.5">
              <div className="rounded-full bg-[#facc15]" style={{ flexGrow: choiceOnePct, minWidth: choiceOnePct ? "8%" : 0, display: choiceOnePct ? undefined : "none" }} />
              <div className="rounded-full bg-[#746126]" style={{ flexGrow: choiceTwoPct, minWidth: choiceTwoPct ? "8%" : 0, display: choiceTwoPct ? undefined : "none" }} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-[12px] font-extrabold leading-snug">
            <p className="m-0 text-[#facc15]">{choiceOnePct}%</p>
            <p className="m-0 text-right text-[#c4ad62]">{choiceTwoPct}%</p>
          </div>
          {custom.darrenNote ? <p className="m-0 mt-3 text-[12px] leading-snug text-white/50">{custom.darrenNote}</p> : null}
        </div>

        <VoterRail
          openRequestKey={voterOpenRequestKey}
          voters={voters}
          total={totalVotes}
          votes={preview.votes}
          options={{
            choiceOne: custom.choiceOneText,
            choiceTwo: custom.choiceTwoText,
          }}
          viewerVote={userVote}
          colors={{ primary: "#facc15", secondary: "#f3dd74" }}
        />
        <TextCardVoteControls
          selectedVote={userVote}
          onCommit={(vote) => handleVote(vote as CustomVote)}
          onShowVoters={() => setVoterOpenRequestKey((current) => current + 1)}
          onUndo={() => participant && (preview.isPreview ? preview.setPreviewVote(null) : removeVoteCustom(custom.id, participant.id))}
          options={[
            {
              value: "choiceOne",
              label: custom.choiceOneText,
              baseClass: "drama-action-btn drama-action-btn--positive border-[#facc15]/22 bg-[#facc15]/9 text-[#facc15]",
              selectedClass: "drama-action-btn drama-action-btn--positive border-[#facc15]/38 bg-[#facc15] text-[#171309]",
            },
            {
              value: "choiceTwo",
              label: custom.choiceTwoText,
              baseClass: "border-[#fb7185]/22 bg-[#fb7185]/9 text-[#fda4af]",
              selectedClass: "border-[#fb7185]/40 bg-[linear-gradient(135deg,#facc15,#fb7185)] text-[#170606]",
            },
          ]}
        />
      </div>
    </article>
  );
}

function PredictionCommentsModal({
  prediction,
  subjectName,
  subjectAvatar,
  subjectId,
  subjectUsername,
  subjectResponseLabel,
  subjectResponseLine,
  participant,
  onClose,
}: {
  prediction: PredictionPost;
  subjectName: string;
  subjectAvatar: string;
  subjectId?: string;
  subjectUsername?: string;
  subjectResponseLabel: string;
  subjectResponseLine: string;
  participant: ReturnType<typeof getCurrentParticipant>;
  onClose: () => void;
}) {
  const addPredictionComment = usePredictionStore(
    (state) => state.addPredictionComment,
  );
  const [draft, setDraft] = useState("");
  const comments = prediction.comments || [];
  const canSend = Boolean(participant && draft.trim());

  const send = () => {
    if (!participant || !draft.trim()) return;
    addPredictionComment(prediction.id, participant, draft);
    setDraft("");
  };

  const useCounterTemplate = () => {
    setDraft((current) =>
      current.trim() ? current : "If this happens I'll ",
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center px-0 pb-0"
      style={{
        background: "rgba(0, 0, 0, 0.32)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
      }}
    >
      <button
        type="button"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
        aria-label="Close prediction comments"
      />
      <div
        className="prediction-comments-modal relative z-[1] flex h-[68vh] max-h-[620px] w-full max-w-[520px] flex-col overflow-hidden rounded-[28px_28px_0_0] border border-white/14 shadow-[0_-8px_40px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-1px_0_rgba(255,255,255,0.05)]"
        style={{
          background:
            "radial-gradient(circle at 18% -10%, rgba(74, 222, 128, 0.11), transparent 36%), radial-gradient(circle at 92% 4%, rgba(56, 189, 248, 0.07), transparent 30%), linear-gradient(180deg, rgba(17, 24, 20, 0.38), rgba(5, 8, 7, 0.48))",
          backdropFilter: "blur(24px) saturate(135%)",
          WebkitBackdropFilter: "blur(24px) saturate(135%)",
        }}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-white/18" />
        <div className="shrink-0 border-b border-white/8 bg-white/[0.018] px-4 py-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <MessageCircle size={18} className="text-[#86efac]" />
              <p className="m-0 truncate text-[14px] font-black text-white">
                Prediction replies
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.045] text-white/70"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
          <div className="rounded-[24px] border border-[#4ade80]/20 bg-[#4ade80]/[0.075] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <div className="flex items-start gap-3">
              <Avatar
                src={subjectAvatar}
                alt={subjectName}
                size={40}
                fallbackText={subjectName.charAt(0)}
                userId={subjectId}
                username={subjectUsername}
                disableRealtime
                className="shrink-0 ring-2 ring-[#071009]"
              />
              <div className="min-w-0">
                <p className="m-0 text-[11px] font-black uppercase tracking-[0.12em] text-[#86efac]">
                  {subjectResponseLabel}
                </p>
                <p className="m-0 mt-1 text-[14px] font-black leading-snug text-white [overflow-wrap:anywhere]">
                  {subjectResponseLine}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {comments.length ? (
            <div className="space-y-3">
              {comments.map((comment: PredictionComment) => (
                <div key={comment.id} className="flex items-start gap-2.5">
                  <Avatar
                    src={comment.commenter.avatar}
                    alt={comment.commenter.name}
                    size={34}
                    fallbackText={comment.commenter.name.charAt(0)}
                    userId={comment.commenter.id}
                    username={comment.commenter.username}
                    disableRealtime
                    className="shrink-0 ring-2 ring-[#071009]"
                  />
                  <div className="min-w-0 flex-1 rounded-[20px] border border-white/10 bg-white/[0.045] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
                    <p className="m-0 truncate text-[12px] font-black text-white">
                      {comment.commenter.name}
                    </p>
                    <p className="m-0 mt-0.5 text-[13px] font-bold leading-snug text-white/78 [overflow-wrap:anywhere]">
                      {comment.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[140px] items-center justify-center rounded-[24px] border border-dashed border-white/10 bg-white/[0.025] px-6 text-center">
              <p className="m-0 text-[13px] font-bold leading-relaxed text-white/42">
                No comments yet. Start the chaos politely.
              </p>
            </div>
          )}
        </div>

        <div className="shrink-0 border-t border-white/8 bg-white/[0.018] px-4 py-3">
          <div className="mb-2 flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={useCounterTemplate}
              className="shrink-0 rounded-full border border-[#38bdf8]/22 bg-[#38bdf8]/10 px-3 py-2 text-[12px] font-black text-[#bae6fd]"
            >
              If this happens I'll...
            </button>
            <button
              type="button"
              onClick={() => setDraft("")}
              className="shrink-0 rounded-full border border-white/8 bg-white/[0.04] px-3 py-2 text-[12px] font-black text-white/52"
            >
              Normal comment
            </button>
          </div>
          <div className="flex items-end gap-2 rounded-[22px] border border-white/10 bg-white/[0.045] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
              maxLength={220}
              placeholder={
                participant ? "Add a comment..." : "Sign in to comment"
              }
              disabled={!participant}
              className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[14px] font-bold leading-snug text-white outline-none placeholder:text-white/32 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={send}
              disabled={!canSend}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#4ade80] text-[#041006] disabled:opacity-35"
              aria-label="Post comment"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function DramaCommentPreview({
  comments,
  accent,
  emptyLabel,
  onOpen,
}: {
  comments?: DramaComment[];
  accent: string;
  emptyLabel: string;
  onOpen: () => void;
}) {
  const [commentIndex, setCommentIndex] = useState(0);
  const visibleComments = comments || [];

  useEffect(() => {
    setCommentIndex(0);
    if (visibleComments.length <= 1) return;
    const timer = window.setInterval(() => {
      setCommentIndex((current) => (current + 1) % visibleComments.length);
    }, 6800);
    return () => window.clearInterval(timer);
  }, [visibleComments.length]);

  const comment = visibleComments[commentIndex] || visibleComments[0];
  return (
    <button
      type="button"
      onClick={onOpen}
      className="drama-comment-preview mb-3 flex w-full items-center gap-3 rounded-[22px] border px-3 py-2.5 text-left transition-transform active:scale-[0.99]"
      style={{
        borderColor: `${accent}2e`,
        background: `linear-gradient(135deg, ${accent}12, rgba(255,255,255,0.035))`,
      }}
      aria-label="Open replies"
    >
      {comment ? (
        <div
          key={comment.id}
          className="flex min-w-0 flex-1 items-center gap-2.5"
          style={{ animation: "predictionCommentSwap 900ms cubic-bezier(0.16,1,0.3,1) both" }}
        >
          <Avatar
            src={comment.commenter.avatar || ""}
            alt={comment.commenter.name}
            size={32}
            fallbackText={comment.commenter.name.charAt(0)}
            userId={comment.commenter.id}
            username={comment.commenter.username}
            disableRealtime
            className="shrink-0 ring-2 ring-[#070907]"
          />
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-[11px] font-black text-white/72">
              {comment.commenter.name}
            </p>
            <p className="m-0 mt-0.5 truncate text-[13px] font-black text-white">
              {comment.text}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border"
            style={{ borderColor: `${accent}40`, color: accent }}
          >
            <MessageCircle size={15} />
          </span>
          <span className="truncate text-[12px] font-black text-white/52">
            {emptyLabel}
          </span>
        </div>
      )}
      <span className="shrink-0 text-[10px] font-black uppercase tracking-[0.12em]" style={{ color: accent }}>
        {visibleComments.length ? `${visibleComments.length} ${visibleComments.length === 1 ? "reply" : "replies"}` : "Reply"}
      </span>
    </button>
  );
}

function DramaCommentsModal({
  postId,
  kind,
  title,
  context,
  comments,
  accent,
  participant,
  onClose,
}: {
  postId: string;
  kind: "rumour" | "promise";
  title: string;
  context: string;
  comments?: DramaComment[];
  accent: string;
  participant: ReturnType<typeof getCurrentParticipant>;
  onClose: () => void;
}) {
  const addDramaComment = useDramaStore((state) => state.addDramaComment);
  const [draft, setDraft] = useState("");
  const canSend = Boolean(participant && draft.trim());
  const send = () => {
    if (!participant || !draft.trim()) return;
    addDramaComment(postId, kind, participant, draft);
    setDraft("");
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center px-0 pb-0" style={{ background: "rgba(0,0,0,0.32)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)" }}>
      <button type="button" className="absolute inset-0 cursor-default" onClick={onClose} aria-label={`Close ${title}`} />
      <div
        className="prediction-comments-modal relative z-[1] flex h-[68vh] max-h-[620px] w-full max-w-[520px] flex-col overflow-hidden rounded-[28px_28px_0_0] border border-white/14 shadow-[0_-8px_40px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(255,255,255,0.12)]"
        style={{ background: `radial-gradient(circle at 18% -10%, ${accent}1c, transparent 36%), linear-gradient(180deg, rgba(17,20,23,0.72), rgba(5,7,9,0.96))`, backdropFilter: "blur(24px) saturate(135%)", WebkitBackdropFilter: "blur(24px) saturate(135%)" }}
      >
        <div className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-white/18" />
        <div className="shrink-0 border-b border-white/8 px-4 py-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <MessageCircle size={18} style={{ color: accent }} />
              <p className="m-0 truncate text-[14px] font-black text-white">{title}</p>
            </div>
            <button type="button" onClick={onClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.045] text-white/70" aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="rounded-[22px] border px-3 py-3" style={{ borderColor: `${accent}2e`, background: `${accent}10` }}>
            <p className="m-0 text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: accent }}>The room is talking</p>
            <p className="m-0 mt-1 text-[14px] font-black leading-snug text-white [overflow-wrap:anywhere]">{context}</p>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {comments?.length ? (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div key={comment.id} className="flex items-start gap-2.5">
                  <Avatar src={comment.commenter.avatar || ""} alt={comment.commenter.name} size={34} fallbackText={comment.commenter.name.charAt(0)} userId={comment.commenter.id} username={comment.commenter.username} disableRealtime className="shrink-0 ring-2 ring-[#071009]" />
                  <div className="min-w-0 flex-1 rounded-[20px] border border-white/10 bg-white/[0.045] px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                    <p className="m-0 truncate text-[12px] font-black text-white">{comment.commenter.name}</p>
                    <p className="m-0 mt-0.5 text-[13px] font-bold leading-snug text-white/78 [overflow-wrap:anywhere]">{comment.text}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex min-h-[140px] items-center justify-center rounded-[24px] border border-dashed border-white/10 bg-white/[0.025] px-6 text-center">
              <p className="m-0 text-[13px] font-bold leading-relaxed text-white/42">No replies yet. Start the thread.</p>
            </div>
          )}
        </div>
        <div className="shrink-0 border-t border-white/8 bg-white/[0.018] px-4 py-3">
          <div className="flex items-end gap-2 rounded-[22px] border border-white/10 bg-white/[0.045] p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} maxLength={220} placeholder={participant ? "Add a reply..." : "Sign in to reply"} disabled={!participant} className="max-h-28 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[14px] font-bold leading-snug text-white outline-none placeholder:text-white/32 disabled:opacity-50" />
            <button type="button" onClick={send} disabled={!canSend} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#061014] disabled:opacity-35" style={{ background: accent }} aria-label="Post reply">
              <Send size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function PredictionCard({ prediction, isHappenedAlready = false }: { prediction: PredictionPost; isHappenedAlready?: boolean }) {
  const { user } = useAuthStore();
  const votePrediction = usePredictionStore((state) => state.votePrediction);
  const removeVotePrediction = usePredictionStore(
    (state) => state.removeVotePrediction,
  );
  const resolvePrediction = usePredictionStore(
    (state) => state.resolvePrediction,
  );
  const [now, setNow] = useState(() => Date.now());
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [voterOpenRequestKey, setVoterOpenRequestKey] = useState(0);
  const [subjectResponseIndex, setSubjectResponseIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const participant = getCurrentParticipant(user);
  const preview = usePreviewCardVotes(prediction.id, prediction.votes, prediction.voters, participant);
  const isPoster = Boolean(
    participant && participant.id === prediction.poster.id,
  );
  const isSubject = Boolean(
    participant &&
      prediction.subject.type === "friend" &&
      participant.id === prediction.subject.id,
  );
  const isInvolved = isPoster || isSubject;
  const deadlineMs = new Date(prediction.deadline).getTime();
  const isDue = now >= deadlineMs;
  const isResolved = Boolean(prediction.verdict);
  const voteValues = Object.values(preview.votes);
  const happensCount = voteValues.filter((vote) => vote === "happens").length;
  const wontCount = voteValues.filter((vote) => vote === "wont").length;
  const totalVotes = happensCount + wontCount;
  const voters = Object.keys(preview.votes)
    .map((id) => preview.voters[id])
    .filter(Boolean);
  const happensPct = totalVotes
    ? Math.round((happensCount / totalVotes) * 100)
    : 50;
  const wontPct = 100 - happensPct;
  const happensBarFlex = totalVotes ? happensCount : 1;
  const wontBarFlex = totalVotes ? wontCount : 1;
  const dramaScore = totalVotes ? 100 - Math.abs(happensPct - 50) * 2 : 76;
  const userVote = participant ? preview.votes[participant.id] : undefined;
  const shouldDelayResultReveal = isHappenedAlready && isDue && !isInvolved;
  const { isRevealed: resultRevealReady, seconds: resultRevealSeconds } =
    useResultRevealCountdown(shouldDelayResultReveal);
  const hasRevealedStats = shouldDelayResultReveal
    ? resultRevealReady
    : Boolean(userVote || isDue || prediction.verdict);
  const subjectName = getSubjectLabel(prediction);
  const subjectAvatar =
    prediction.subject.type === "friend" ? prediction.subject.avatar || "" : "";
  const subjectUsername =
    prediction.subject.type === "friend"
      ? prediction.subject.username
      : undefined;
  const subjectId =
    prediction.subject.type === "friend" ? prediction.subject.id : undefined;
  const subjectResponseLine =
    prediction.subjectThought || `${subjectName} hasn't said anything about this yet.`;
  const subjectResponseLabel = prediction.subjectThought
    ? `${subjectName} thinks it ${prediction.subjectOutcome === "wont" ? "won't happen" : "will happen"}`
    : subjectName;
  const subjectResponseItems = useMemo(
    () => [
      {
        kind: "thought" as const,
        label: subjectUsername || subjectName,
        line: subjectResponseLine,
      },
      ...(prediction.comments || []).map((comment) => ({
        kind: "comment" as const,
        label: comment.commenter.username || comment.commenter.name,
        line: comment.text,
      })),
    ],
    [prediction.comments, subjectName, subjectResponseLine, subjectUsername],
  );

  useEffect(() => {
    setSubjectResponseIndex(0);
    if (subjectResponseItems.length <= 1) return;
    const rotationTimer = window.setInterval(() => {
      setSubjectResponseIndex((current) =>
        (current + 1) % subjectResponseItems.length,
      );
    }, 6800);
    return () => window.clearInterval(rotationTimer);
  }, [prediction.id, subjectResponseItems.length]);

  const displayedSubjectResponse =
    subjectResponseItems[subjectResponseIndex] || subjectResponseItems[0]!;
  const handleVote = (vote: "happens" | "wont") => {
    if (!participant || prediction.verdict) return;
    if (preview.isPreview) { preview.setPreviewVote(vote); return; }
    votePrediction(prediction.id, participant, vote);
  };

  const handleResolve = (verdict: PredictionVerdict) => {
    if (!isInvolved || !isDue) return;
    resolvePrediction(prediction.id, verdict);
  };

  return (
    <article data-text-card-kind="prediction" data-cinematic-text-preview={getCinematicTextPreviewKind(prediction.id, prediction.photoUrl, "prediction")} className="pop-prediction-card drama-card drama-card--prediction relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[30px] border border-white/[0.09] bg-[linear-gradient(145deg,rgba(17,22,22,0.98),rgba(5,7,8,0.99))] p-4 shadow-[0_28px_86px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.07)] sm:p-5 md:p-6">

      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.035),transparent_18%,rgba(0,0,0,0.22)_100%)]" />
      <div className="prediction-card-content relative flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden">
        <TextCardHeading source={prediction.sourceRef} cardId={prediction.id} author={prediction.poster} category="Prediction" action="made a" accent="#4ade80" createdAt={prediction.createdAt} deadline={!prediction.verdict ? prediction.deadline : undefined} now={now}
          optionsMenu={<WeekHighlightMenu item={{ type: "prediction", id: prediction.id, createdAt: prediction.createdAt, prediction }} happenedAlready={isHappenedAlready} />} />
        <TextCardDeclaration text={prediction.text} accent="#4ade80" media={Boolean(prediction.photoUrl)} fixedPlayLayout={!prediction.photoUrl} preview={preview.isPreview} cinematic={Boolean(getCinematicTextPreviewKind(prediction.id, prediction.photoUrl, "prediction"))} />
        <TextCardPhoto url={prediction.photoUrl} alt="Photo with prediction" />

        <div className="play-card-vote-summary mb-4 overflow-hidden rounded-[26px] border border-white/8 bg-black/24 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]" style={isHappenedAlready ? { paddingTop: "18px", paddingBottom: "18px" } : undefined}>
          {getCinematicTextPreviewKind(prediction.id, prediction.photoUrl, "prediction") ? (
            <>
            <div className="promise-tug-stage">
              <PromiseTugFigures
                voters={voters}
                votes={Object.fromEntries(Object.entries(preview.votes).map(([id, choice]) => [id, choice === "happens" ? "keep" : "break"]))}
                reveal={isHappenedAlready && resultRevealReady}
                active={preview.isPreview || (!isDue && !isResolved)}
                colors={['#4ade80', '#7cae8d']}
              />
              <div className="promise-tug-rope mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/8 bg-white/[0.07] p-0.5">
                <div className="flex-1 rounded-full bg-[linear-gradient(90deg,#4ade80,#4ade80)]" style={{ flexGrow: happensPct }} />
                <div className="flex-1 rounded-full bg-[linear-gradient(90deg,#315e42,#4f7c5b)]" style={{ flexGrow: wontPct }} />
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.1em]">
              <span className="text-[#4ade80]">{happensPct}%</span>
              <span className="text-right text-[#9ec8aa]">{wontPct}%</span>
            </div>
            </>
          ) : hasRevealedStats ? (
            <>
              <div className="mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/8 bg-white/[0.07] p-0.5">
                {(happensCount > 0 || totalVotes === 0) && (
                  <div
                    className="prediction-tug-frozen min-w-[8%] rounded-full bg-[linear-gradient(90deg,#4ade80,#4ade80)] transition-[flex-grow] duration-500"
                    style={{
                      flexGrow: happensBarFlex,
                      opacity: isResolved
                        ? prediction.verdict === "happened" ? 1 : 0.46
                        : totalVotes === 0 ? 0.42 : 1,
                    }}
                  />
                )}
                {(wontCount > 0 || totalVotes === 0) && (
                  <div
                    className="prediction-tug-frozen min-w-[8%] rounded-full bg-[linear-gradient(90deg,#315e42,#4f7c5b)] transition-[flex-grow] duration-500"
                    style={{
                      flexGrow: wontBarFlex,
                      opacity: isResolved
                        ? prediction.verdict === "didnt" ? 1 : 0.46
                        : totalVotes === 0 ? 0.42 : 1,
                    }}
                  />
                )}
              </div>
              <div className="flex items-center justify-between gap-3 text-[10px] font-black uppercase tracking-[0.1em]">
                <span className="inline-flex min-w-0 max-w-[48%] items-center gap-1 leading-tight text-[#4ade80]">
                  {happensPct}%
                </span>
                <span className="inline-flex min-w-0 max-w-[48%] items-center gap-1 text-right leading-tight text-[#9ec8aa]">
                  {wontPct}%
                </span>
              </div>
            </>
          ) : shouldDelayResultReveal ? (
            <ResultRevealCountdown accent="#4ade80" seconds={resultRevealSeconds} />
          ) : (
            <div className="mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/8 bg-white/[0.07] p-0.5">
              <div className="prediction-tug-happens rounded-full bg-[linear-gradient(90deg,#4ade80,#4ade80)]" />
              <div className="prediction-tug-wont rounded-full bg-[linear-gradient(90deg,#315e42,#4f7c5b)]" />
            </div>
          )}
        </div>

        {!shouldDelayResultReveal || resultRevealReady ? <VoterRail
          openRequestKey={voterOpenRequestKey}
          voters={voters}
          total={totalVotes}
          votes={preview.votes}
          options={{
            happens: isDue ? "Predicted yes" : "Will happen",
            wont: isDue ? "Predicted no" : "Won't happen",
          }}
          viewerVote={userVote}
          resultsAvailable={isHappenedAlready}
          colors={{ primary: "#4ade80", secondary: "#a1e9b6" }}
        /> : null}
        <div className="mt-0">
          {shouldDelayResultReveal && !resultRevealReady ? null : prediction.verdict ? (
            <div
              className={`prediction-verdict-card flex min-h-14 items-center justify-between gap-3 rounded-[18px] border px-3.5 py-2.5 ${
                prediction.verdict === "happened"
                  ? "border-[#4ade80]/28 bg-[#4ade80]/10 text-[#e1f8a2] shadow-[0_10px_26px_rgba(74,222,128,0.1)]"
                  : "border-[#fda4af]/28 bg-[#fb7185]/10 text-[#fecdd3] shadow-[0_10px_26px_rgba(251,113,133,0.1)]"
              }`}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border ${
                    prediction.verdict === "happened"
                      ? "border-[#4ade80]/25 bg-[#4ade80]/14 text-[#e1f8a2]"
                      : "border-[#fda4af]/25 bg-[#fb7185]/14 text-[#fecdd3]"
                  }`}
                >
                  {prediction.verdict === "happened" ? <Check size={17} /> : <X size={17} />}
                </div>
                <p className="m-0 min-w-0 truncate text-[13px] font-black leading-tight">
                  {prediction.verdict === "happened" ? "It happened" : "It didn't happen"}
                </p>
              </div>
              <p className="m-0 shrink-0 text-right text-[11px] font-black uppercase leading-tight tracking-[0.08em]">
                {prediction.poster.name} was {prediction.verdict === "happened" ? "right" : "wrong"}
              </p>
            </div>
          ) : isDue && isInvolved ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleResolve("happened")}
                className="prediction-pressable min-h-14 rounded-[20px] border border-[#4ade80]/35 bg-[#4ade80]/14 px-3 text-[13px] font-black text-[#4ade80] shadow-[0_12px_28px_rgba(74,222,128,0.12)]"
              >
                IT HAPPENED
              </button>
              <button
                type="button"
                onClick={() => handleResolve("didnt")}
                className="prediction-pressable min-h-14 rounded-[20px] border border-white/10 bg-white/[0.045] px-3 text-[13px] font-black text-white/80 shadow-[0_12px_28px_rgba(0,0,0,0.2)]"
              >
                DIDN'T HAPPEN
              </button>
            </div>
          ) : isDue ? (
            <div className="flex min-h-14 items-center justify-center rounded-[20px] border border-white/10 bg-white/[0.035] px-4 text-center text-[11px] font-black uppercase tracking-[0.1em] text-white/48">
              Waiting for {prediction.poster.name}
              {prediction.subject.type === "friend"
                ? ` or ${prediction.subject.name}`
                : ""}{" "}
              to confirm what happened
            </div>
          ) : (
            <TextCardVoteControls
              selectedVote={userVote}
              onCommit={(vote) => handleVote(vote as PredictionVote)}
              onShowVoters={() => setVoterOpenRequestKey((current) => current + 1)}
              onUndo={() => participant && (preview.isPreview ? preview.setPreviewVote(null) : removeVotePrediction(prediction.id, participant.id))}
              options={[
                {
                  value: "happens",
                  label: "HAPPENS",
                  baseClass: "prediction-emphasis-happens drama-action-btn drama-action-btn--positive border-[#4ade80]/22 bg-[#4ade80]/9 text-[#4ade80]",
                  selectedClass: "prediction-emphasis-happens drama-action-btn drama-action-btn--positive border-[#4ade80]/35 bg-[linear-gradient(135deg,#4ade80,#22c55e)] text-[#061006] shadow-[0_10px_24px_rgba(74,222,128,0.24)]",
                },
                {
                  value: "wont",
                  label: "WON'T HAPPEN",
                  baseClass: "prediction-emphasis-wont drama-action-btn drama-action-btn--negative border-[#fb7185]/22 bg-[#fb7185]/9 text-[#fda4af]",
                  selectedClass: "prediction-emphasis-wont drama-action-btn drama-action-btn--negative border-[#fb7185]/40 bg-[linear-gradient(135deg,#fb7185,#f97316)] text-[#160605] shadow-[0_10px_24px_rgba(251,113,133,0.2)]",
                },
              ]}
            />
          )}

        </div>
      </div>
      {isCommentsOpen ? (
        <PredictionCommentsModal
          prediction={prediction}
          subjectName={subjectName}
          subjectAvatar={subjectAvatar}
          subjectId={subjectId}
          subjectUsername={subjectUsername}
          subjectResponseLabel={subjectResponseLabel}
          subjectResponseLine={subjectResponseLine}
          participant={participant}
          onClose={() => setIsCommentsOpen(false)}
        />
      ) : null}
    </article>
  );
}

export function DealCard({ deal, isHappenedAlready = false }: { deal: DealPost; isHappenedAlready?: boolean }) {
  const { user } = useAuthStore();
  const voteDeal = useDealStore((state) => state.voteDeal);
  const removeVoteDeal = useDealStore((state) => state.removeVoteDeal);
  const resolveDeal = useDealStore((state) => state.resolveDeal);
  const [now, setNow] = useState(() => Date.now());
  const [voterOpenRequestKey, setVoterOpenRequestKey] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const participant = getCurrentParticipant(user);
  const preview = usePreviewCardVotes(deal.id, deal.votes, deal.voters, participant);
  const isCreator = Boolean(participant && participant.id === deal.creator.id);
  const isSubject = Boolean(
    participant &&
      deal.subject.type === "friend" &&
      participant.id === deal.subject.id,
  );
  const isInvolved = (isCreator || isSubject) && !(deal.confirmations || []).some(item => item.status !== "accepted");
  const isDue = now >= new Date(deal.resolutionDate).getTime();
  const isResolved = Boolean(deal.result);
  const voteValues = Object.values(preview.votes);
  const happensCount = voteValues.filter((vote) => vote === "happens").length;
  const wontCount = voteValues.filter((vote) => vote === "wont").length;
  const totalVotes = happensCount + wontCount;
  const voters = Object.keys(preview.votes)
    .map((id) => preview.voters[id])
    .filter(Boolean);
  const happensPct = totalVotes
    ? Math.round((happensCount / totalVotes) * 100)
    : 50;
  const wontPct = 100 - happensPct;
  const userVote = participant ? preview.votes[participant.id] : undefined;
  const shouldDelayResultReveal = isHappenedAlready && isDue && !isInvolved;
  const { isRevealed: resultRevealReady, seconds: resultRevealSeconds } =
    useResultRevealCountdown(shouldDelayResultReveal);
  const subjectName = getDealSubjectLabel(deal);
  const subjectAvatar =
    deal.subject.type === "friend" ? deal.subject.avatar || "" : "";
  const subjectId =
    deal.subject.type === "friend" ? deal.subject.id : undefined;
  const subjectUsername =
    deal.subject.type === "friend" ? deal.subject.username : undefined;
  const resultCopy: Record<
    DealResult,
    { label: string; line: string; color: string }
  > = {
    won: {
      label: "Deal Won",
      line: `${deal.creator.name} won the deal.`,
      color: "#bae6fd",
    },
    lost: {
      label: "Deal Lost",
      line: `${deal.creator.name} lost the deal.`,
      color: "#7dd3fc",
    },
    progress: {
      label: "Still In Progress",
      line: "The story is not finished yet.",
      color: "#67e8f9",
    },
  };

  const handleVote = (vote: "happens" | "wont") => {
    if (!participant || deal.result) return;
    if (preview.isPreview) { preview.setPreviewVote(vote); return; }
    voteDeal(deal.id, participant, vote);
  };

  return (
    <article data-text-card-kind="deal" data-cinematic-text-preview={getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal")} className="pop-prediction-card drama-card drama-card--deal relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-[30px] border border-[#0284c7]/18 bg-[linear-gradient(180deg,#111010,#060708)] p-4 shadow-[0_30px_90px_rgba(0,0,0,0.58),0_0_42px_rgba(56,189,248,0.045),inset_0_1px_0_rgba(255,255,255,0.07)] sm:p-5 md:p-6">

      <InteractionConfirmation postId={deal.id} confirmations={deal.confirmations} />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_16%_8%,rgba(56,189,248,0.11),transparent_28%),radial-gradient(circle_at_86%_0%,rgba(255,255,255,0.05),transparent_30%),linear-gradient(180deg,rgba(15,13,13,0.98),rgba(5,6,7,1))]" />
      <div className="prediction-card-content drama-card-inner relative flex min-h-0 flex-1 touch-pan-y flex-col overflow-hidden">
        <TextCardHeading source={deal.sourceRef} cardId={deal.id} author={deal.creator} category="Deal" action="made a" accent="#7dd3fc" createdAt={deal.createdAt} deadline={!deal.result ? deal.resolutionDate : undefined} now={now}
          optionsMenu={<WeekHighlightMenu item={{ type: "deal", id: deal.id, createdAt: deal.createdAt, deal }} happenedAlready={isHappenedAlready} />} />
        <TextCardDeclaration text={deal.event} accent="#7dd3fc" media={Boolean(deal.photoUrl)} fixedPlayLayout={!deal.photoUrl} preview={preview.isPreview} cinematic={Boolean(getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal"))}>
          <div className="deal-stakes mt-4 text-left">
            <div className="deal-stake-outcome">
              <p className="deal-stake-label m-0 text-[12px] font-extrabold uppercase tracking-[0.06em] text-[#7dd3fc]">{isDue ? "If I won" : "If I win"}</p>
              <p className="deal-stake-copy m-0 text-[clamp(18px,5vw,22px)] font-bold leading-[1.2] tracking-[-0.02em] text-white/95 [overflow-wrap:anywhere]">{deal.winOutcome}</p>
            </div>
            <div className="deal-stake-outcome deal-stake-outcome--lose mt-3 border-t border-white/20 pt-3">
              <p className="deal-stake-label m-0 text-[12px] font-extrabold uppercase tracking-[0.06em] text-[#b8bad0]">{isDue ? "If I lost" : "If I lose"}</p>
              <p className="deal-stake-copy m-0 text-[clamp(18px,5vw,22px)] font-bold leading-[1.2] tracking-[-0.02em] text-white/95 [overflow-wrap:anywhere]">{deal.loseOutcome}</p>
            </div>
          </div>
        </TextCardDeclaration>
        <TextCardPhoto url={deal.photoUrl} alt="Photo with deal" />

        <div className="play-card-vote-summary drama-stats-panel mb-4 overflow-hidden rounded-[26px] border border-[#0284c7]/14 bg-black/26 p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]" style={isHappenedAlready ? { paddingTop: "18px", paddingBottom: "18px" } : undefined}>
          {shouldDelayResultReveal && !resultRevealReady ? (
            <ResultRevealCountdown accent="#7dd3fc" seconds={resultRevealSeconds} />
          ) : <>
          <div className={getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal") ? 'promise-tug-stage' : undefined}>
          {getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal") && <PromiseTugFigures voters={voters} votes={Object.fromEntries(Object.entries(preview.votes).map(([id, choice]) => [id, choice === "happens" ? "keep" : "break"]))} reveal={isHappenedAlready && resultRevealReady} active={preview.isPreview || (!isDue && !isResolved)} colors={['#38bdf8', '#e0f2fe']} />}
          <div className={`${getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal") ? 'promise-tug-rope ' : ''}mb-3 flex h-5 gap-1 overflow-hidden rounded-full border border-white/8 bg-white/[0.07] p-0.5`}>
            <div
              className={`${getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal") ? '' : isDue ? "prediction-tug-frozen" : "prediction-tug-happens"} min-w-[8%] rounded-full bg-[linear-gradient(90deg,#38bdf8,#7dd3fc)]`}
              style={{
                flexGrow: totalVotes ? happensCount : 1,
                minWidth: isDue && totalVotes > 0 && happensCount === 0 ? 0 : "8%",
                display: isDue && totalVotes > 0 && happensCount === 0 ? "none" : undefined,
                opacity: isResolved
                  ? deal.result === "won" ? 1 : deal.result === "progress" ? 0.72 : 0.46
                  : totalVotes ? 1 : 0.42,
              }}
            />
            <div
              className={`${getCinematicTextPreviewKind(deal.id, deal.photoUrl, "deal") ? '' : isDue ? "prediction-tug-frozen" : "prediction-tug-wont"} min-w-[8%] rounded-full bg-[linear-gradient(90deg,#bae6fd,#e0f2fe)]`}
              style={{
                flexGrow: totalVotes ? wontCount : 1,
                minWidth: isDue && totalVotes > 0 && wontCount === 0 ? 0 : "8%",
                display: isDue && totalVotes > 0 && wontCount === 0 ? "none" : undefined,
                opacity: isResolved
                  ? deal.result === "lost" ? 1 : deal.result === "progress" ? 0.72 : 0.46
                  : totalVotes ? 1 : 0.8,
              }}
            />
          </div>
          </div>
          <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.1em]">
            <span className="text-[#7dd3fc]">
              {happensPct}%
            </span>
            <span className="text-[#e0f2fe]">
              {wontPct}%
            </span>
          </div>
          </>}
        </div>

        {!shouldDelayResultReveal || resultRevealReady ? <VoterRail
          openRequestKey={voterOpenRequestKey}
          voters={voters}
          total={totalVotes}
          votes={preview.votes}
          options={{
            happens: isDue ? "Predicted yes" : "Will happen",
            wont: isDue ? "Predicted no" : "Won't happen",
          }}
          viewerVote={userVote}
          resultsAvailable={isHappenedAlready}
          colors={{ primary: "#38bdf8", secondary: "#bae6fd" }}
        /> : null}
        <div className="mt-0">
          {shouldDelayResultReveal && !resultRevealReady ? null : deal.result ? (
            <div className="prediction-verdict-card flex min-h-14 items-center gap-2.5 rounded-[18px] border border-[#7dd3fc]/30 bg-[linear-gradient(135deg,rgba(56,189,248,0.16),rgba(125,211,252,0.06)),rgba(8,8,8,0.7)] px-3.5 py-2.5 text-[#bae6fd] shadow-[0_12px_30px_rgba(56,189,248,0.12),inset_0_1px_0_rgba(255,255,255,0.08)]">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] border border-[#7dd3fc]/30 bg-[#0284c7]/16 text-[#7dd3fc]">
                {deal.result === "won" ? <Check size={17} /> : deal.result === "lost" ? <X size={17} /> : <Handshake size={17} />}
              </div>
              <p className="m-0 min-w-0 flex-1 truncate text-[13px] font-black leading-tight">
                <span className="uppercase tracking-[0.06em]">{resultCopy[deal.result].label}</span>
                <span className="mx-1.5 text-[#7dd3fc]/60">—</span>
                {deal.result === "won"
                  ? deal.winOutcome
                  : deal.result === "lost"
                    ? deal.loseOutcome
                    : resultCopy[deal.result].line}
              </p>
            </div>
          ) : isDue && isInvolved ? (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => resolveDeal(deal.id, "won")}
                className="prediction-pressable min-h-14 rounded-[20px] border border-[#0284c7]/30 bg-[#0284c7]/12 px-3 text-[12px] font-black text-[#7dd3fc]"
              >
                IT HAPPENED
              </button>
              <button
                type="button"
                onClick={() => resolveDeal(deal.id, "lost")}
                className="prediction-pressable min-h-14 rounded-[20px] border border-white/10 bg-white/[0.045] px-3 text-[12px] font-black text-white/80"
              >
                DIDN'T HAPPEN
              </button>
            </div>
          ) : isDue ? (
            <div className="flex min-h-14 items-center justify-center rounded-[20px] border border-[#0284c7]/14 bg-[#0284c7]/[0.045] px-4 text-center text-[11px] font-black uppercase tracking-[0.1em] text-[#7dd3fc]/55">
              Waiting for {deal.creator.name}
              {deal.subject.type === "friend" ? ` or ${deal.subject.name}` : ""} to confirm the deal
            </div>
          ) : (
            <TextCardVoteControls
              selectedVote={userVote}
              onCommit={(vote) => handleVote(vote as PredictionVote)}
              onShowVoters={() => setVoterOpenRequestKey((current) => current + 1)}
              onUndo={() => participant && (preview.isPreview ? preview.setPreviewVote(null) : removeVoteDeal(deal.id, participant.id))}
              options={[
                {
                  value: "happens",
                  label: "WILL HAPPEN",
                  baseClass: "drama-action-btn drama-action-btn--positive border-[#38bdf8]/22 bg-[#38bdf8]/9 text-[#bae6fd]",
                  selectedClass: "drama-action-btn drama-action-btn--positive border-[#38bdf8]/50 bg-[linear-gradient(135deg,#38bdf8,#7dd3fc)] text-[#082f49]",
                },
                {
                  value: "wont",
                  label: "WON'T HAPPEN",
                  baseClass: "drama-action-btn drama-action-btn--negative border-[#e0f2fe]/40 bg-[#e0f2fe]/14 text-[#e0f2fe]",
                  selectedClass: "drama-action-btn drama-action-btn--negative border-[#e0f2fe]/60 bg-[linear-gradient(135deg,#bae6fd,#e0f2fe)] text-[#082f49]",
                },
              ]}
            />
          )}

        </div>
      </div>
    </article>
  );
}

export function PredictionFeedScreen({
  kind = "predictions",
  externalItems = [],
  uploadRequest,
  focusId,
  onRefresh,
  lifecycleSection = "upcoming",
  deadlineReviewOpen,
  onDeadlineReviewOpenChange,
  onDeadlineReviewCountChange,
}: {
  kind?: DramaFeedKind;
  externalItems?: PredictionFeedExternalItem[];
  uploadRequest?: TextCardUploadRequest | null;
  focusId?: string;
  onRefresh?: () => Promise<void> | void;
  lifecycleSection?: TextCardLifecycleSection;
  deadlineReviewOpen: boolean;
  onDeadlineReviewOpenChange: (open: boolean) => void;
  onDeadlineReviewCountChange: (count: number) => void;
}) {
  const showcaseMode = useShowcaseMode();
  const predictions = usePredictionStore((state) => state.predictions);
  const deals = useDealStore((state) => state.deals);
  const rumours = useDramaStore((state) => state.rumours);
  const promises = useDramaStore((state) => state.promises);
  const customs = useDramaStore((state) => state.customs || []);
  const dramaPostIds = [...predictions, ...deals, ...rumours, ...promises, ...customs]
    .map((post) => post.id).sort().join(",");
  useEffect(() => subscribeToDramaCards(dramaPostIds.split(",")), [dramaPostIds]);
  useEffect(() => {
    void loadDramaFeed();
  }, []);
  useEffect(() => {
    const refreshSharedResults = () => {
      if (document.visibilityState === "visible") {
        void loadDramaFeed();
      }
    };
    window.addEventListener("focus", refreshSharedResults);
    document.addEventListener("visibilitychange", refreshSharedResults);
    return () => {
      window.removeEventListener("focus", refreshSharedResults);
      document.removeEventListener("visibilitychange", refreshSharedResults);
    };
  }, []);
  const reelRef = useRef<HTMLDivElement>(null);
  const scrollFrameRef = useRef<number | null>(null);
  const scrollSettleTimerRef = useRef<number | null>(null);
  const isFeedScrollingRef = useRef(false);
  const [currentFeedIndex, setCurrentFeedIndex] = useState(0);
  const [refreshingLatest, setRefreshingLatest] = useState(false);
  const [refreshPullProgress, setRefreshPullProgress] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [deadlineIntroHidden, setDeadlineIntroHidden] = useState(false);
  const [deadlineIntroPreferenceLoaded, setDeadlineIntroPreferenceLoaded] =
    useState(false);
  const [showDeadlineIntro, setShowDeadlineIntro] = useState(false);
  const [doneUploadNonce, setDoneUploadNonce] = useState<number | null>(null);
  const [hiddenUploadNonce, setHiddenUploadNonce] = useState<number | null>(
    null,
  );
  const visibleUploadRequest =
    uploadRequest && hiddenUploadNonce !== uploadRequest.nonce
      ? uploadRequest
      : null;
  const uploadDone =
    Boolean(visibleUploadRequest) &&
    doneUploadNonce === visibleUploadRequest?.nonce;
  const pullStartYRef = useRef<number | null>(null);
  const pullStartXRef = useRef<number | null>(null);
  const pullProgressRef = useRef(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      setDeadlineIntroHidden(
        window.localStorage.getItem(DEADLINE_REVIEW_INTRO_KEY) === "1",
      );
    } finally {
      setDeadlineIntroPreferenceLoaded(true);
    }
  }, []);

  const refreshLatestCards = () => {
    const reel = reelRef.current;
    if (refreshingLatest) {
      setRefreshPullProgress(0);
      pullProgressRef.current = 0;
      return;
    }
    setRefreshingLatest(true);
    setRefreshPullProgress(1);
    void Promise.all([loadDramaFeed(true), onRefresh?.()]).finally(() => {
      window.setTimeout(() => {
        setRefreshingLatest(false);
        setRefreshPullProgress(0);
        pullProgressRef.current = 0;
        setCurrentFeedIndex(0);
        reel?.scrollTo({ top: 0, behavior: "smooth" });
      }, 260);
    });
  };
  const orderedItems = useMemo(() => {
    if (kind === "rumours") {
      return sortFeedItemsByNewest(
        rumours.map((rumour) => ({
          type: "rumour" as const,
          id: rumour.id,
          createdAt: rumour.createdAt,
          rumour,
        })),
      );
    }

    if (kind === "deals") {
      return sortFeedItemsByNewest(
        deals.map((deal) => ({
          type: "deal" as const,
          id: deal.id,
          createdAt: deal.createdAt,
          deal,
        })),
      );
    }

    if (kind === "promises") {
      return sortFeedItemsByNewest(
        promises.map((promise) => ({
          type: "promise" as const,
          id: promise.id,
          createdAt: promise.createdAt,
          promise,
        })),
      );
    }

    if (kind === "custom") {
      return sortFeedItemsByNewest(
        customs.map((custom) => ({
          type: "custom" as const,
          id: custom.id,
          createdAt: custom.createdAt,
          custom,
        })),
      );
    }

    const predictionItems = predictions.map((prediction) => ({
      type: "prediction" as const,
      id: prediction.id,
      createdAt: prediction.createdAt,
      prediction,
    }));
    const dealItems = deals.map((deal) => ({
      type: "deal" as const,
      id: deal.id,
      createdAt: deal.createdAt,
      deal,
    }));
    const rumourItems = rumours.map((rumour) => ({
      type: "rumour" as const,
      id: rumour.id,
      createdAt: rumour.createdAt,
      rumour,
    }));
    const promiseItems = promises.map((promise) => ({
      type: "promise" as const,
      id: promise.id,
      createdAt: promise.createdAt,
      promise,
    }));
    const customItems = customs.map((custom) => ({
      type: "custom" as const,
      id: custom.id,
      createdAt: custom.createdAt,
      custom,
    }));

    if (kind === "all") {
      return mixFeedTypesEvenly([
        { type: "external", items: externalItems },
        { type: "prediction", items: predictionItems },
        { type: "deal", items: dealItems },
        { type: "rumour", items: rumourItems },
        { type: "promise", items: promiseItems },
        { type: "custom", items: customItems },
      ]);
    }

    return sortFeedItemsByNewest([...predictionItems, ...dealItems]);
  }, [customs, deals, externalItems, kind, predictions, promises, rumours]);

  const deadlineReviewItems = useMemo(
    () => orderedItems
      .filter((item) => isNeedsResultItem(item, now))
      .sort((a, b) => lifecycleSortTime(a, "needs_result") - lifecycleSortTime(b, "needs_result")),
    [now, orderedItems],
  );
  const activeItems = useMemo(
    () => {
      const items = orderedItems.filter((item) =>
        lifecycleSection === "completed"
          ? isCompletedItem(item, now)
          : lifecycleSection === "needs_result"
            ? isNeedsResultItem(item, now)
            : !isNeedsResultItem(item, now) && !isCompletedItem(item, now),
      );
      if (lifecycleSection === "completed") {
        items.sort((a, b) => lifecycleSortTime(b, "completed") - lifecycleSortTime(a, "completed"));
        if (showcaseMode) {
          const createdAt = new Date(now - 7 * 86_400_000).toISOString();
          const resolvedAt = new Date(now - 86_400_000).toISOString();
          const mira = { id: "local-preview-mira", name: "Mira", avatar: "/images/friend-circle-previews/mira.webp" };
          const arjun = { id: "local-preview-arjun", name: "Arjun", avatar: "/images/friend-circle-previews/arjun.webp" };
          const ananya = { id: "local-preview-ananya", name: "Ananya", avatar: "/images/feed-avatars/riya.webp" };
          const akash = { id: "local-preview-akash", name: "Akash", avatar: "/images/friend-circle-previews/rohan.webp" };
          const previewVoters = { [arjun.id]: arjun, [ananya.id]: ananya, [akash.id]: akash };
          const completedPreviews: PredictionFeedItem[] = [];
          if (kind === "all" || kind === "predictions") {
            const prediction: PredictionPost = {
              id: "local-completed-prediction-preview", text: "Arjun will cancel the Goa plan at the last minute.", sourceRef: getPreviewCardSourceRef("local-completed-prediction-preview"),
              subject: { type: "friend", id: arjun.id, name: arjun.name }, poster: mira,
              createdAt, deadline: resolvedAt, resolvedAt, verdict: "happened",
              votes: { [ananya.id]: "wont", [akash.id]: "wont", [arjun.id]: "happens" }, voters: previewVoters,
            };
            completedPreviews.push({ type: "prediction", id: prediction.id, createdAt, prediction });
            const missed: PredictionPost = { ...prediction, id: "local-completed-prediction-missed-preview", text: groupChatPlayCards.prediction.statement, sourceRef: getPreviewCardSourceRef("local-completed-prediction-missed-preview"), verdict: "didnt" };
            completedPreviews.push({ type: "prediction", id: missed.id, createdAt, prediction: missed });
          }
          if (kind === "all" || kind === "deals") {
            const deal: DealPost = {
              id: "local-completed-deal-preview", scope: "friend", sourceRef: getPreviewCardSourceRef("local-completed-deal-preview"), subject: { type: "friend", id: arjun.id, name: arjun.name },
              event: "Arjun makes it to the gym before 7 AM.", winOutcome: "I buy him breakfast.", loseOutcome: "He buys the crew coffee.",
              creator: { id: "local-preview-riya", name: "Riya", avatar: "/images/feed-avatars/riya.webp" },
              createdAt, resolutionDate: resolvedAt, resolvedAt, result: "won",
              votes: { [ananya.id]: "wont", [akash.id]: "wont", [arjun.id]: "happens" }, voters: previewVoters,
            };
            completedPreviews.push({ type: "deal", id: deal.id, createdAt, deal });
            const lost: DealPost = { ...deal, id: "local-completed-deal-lost-preview", sourceRef: getPreviewCardSourceRef("local-completed-deal-lost-preview"), event: groupChatPlayCards.deal.event, winOutcome: groupChatPlayCards.deal.winOutcome, loseOutcome: groupChatPlayCards.deal.loseOutcome, result: "lost" };
            completedPreviews.push({ type: "deal", id: lost.id, createdAt, deal: lost });
          }
          if (kind === "all" || kind === "rumours") {
            const rumour: RumourPost = {
              id: "local-completed-rumour-preview", statement: "Someone in our group has a secret crush.", sourceRef: getPreviewCardSourceRef("local-completed-rumour-preview"),
              sourceLabel: "Heard in the group chat", heatLabel: "Whispers", poster: { id: "local-preview-isha", name: "Isha", avatar: "/images/feed-avatars/isha.webp" },
              createdAt, deadline: resolvedAt, status: "confirmed",
              votes: { [ananya.id]: "cap", [akash.id]: "cap", [arjun.id]: "believe" }, voters: previewVoters,
            };
            completedPreviews.push({ type: "rumour", id: rumour.id, createdAt, rumour });
            const falseRumour: RumourPost = { ...rumour, id: "local-completed-rumour-false-preview", statement: "Arjun has a secret crush on someone in our group.", sourceRef: getPreviewCardSourceRef("local-completed-rumour-false-preview"), status: "false" };
            completedPreviews.push({ type: "rumour", id: falseRumour.id, createdAt, rumour: falseRumour });
          }
          if (kind === "all" || kind === "custom") {
            const custom: CustomPost = {
              id: "local-completed-custom-preview", statement: "One free weekend. Beach or mountains?",
              creator: { id: "local-preview-priya", name: "Priya", avatar: "/images/feed-avatars/priya.webp" },
              choiceOneText: "Beach", choiceTwoText: "Mountains", toneLabel: "Settle the group chat", scope: "friends",
              createdAt, closesAt: resolvedAt, closedAt: resolvedAt,
              votes: { [ananya.id]: "choiceTwo", [akash.id]: "choiceTwo", [arjun.id]: "choiceOne" }, voters: previewVoters,
            };
            completedPreviews.push({ type: "custom", id: custom.id, createdAt, custom });
            const alternate: CustomPost = { ...custom, id: "local-completed-custom-movie-preview", statement: "Friday night. Karaoke or a movie?", choiceOneText: "Karaoke", choiceTwoText: "Movie", votes: { [ananya.id]: "choiceTwo", [akash.id]: "choiceTwo", [arjun.id]: "choiceOne" } };
            completedPreviews.push({ type: "custom", id: alternate.id, createdAt, custom: alternate });
          }
          items.unshift(...completedPreviews);
        }
        if (showcaseMode && (kind === "all" || kind === "promises")) {
          const createdAt = new Date(now - 7 * 86_400_000).toISOString();
          const preview: PromisePost = {
            id: "local-completed-promise-preview",
            sourceRef: getPreviewCardSourceRef("local-completed-promise-preview"),
            promise: "I will finally book our Goa tickets.",
            audience: "crew", targetLabel: "the crew",
            dueAt: new Date(now - 86_400_000).toISOString(), createdAt,
            maker: { id: "local-preview-mira", name: "Mira", avatar: "/images/friend-circle-previews/mira.webp" },
            votes: { "local-preview-ananya": "break", "local-preview-akash": "break", "local-preview-arjun": "keep" },
            voters: {
              "local-preview-ananya": { id: "local-preview-ananya", name: "Ananya", avatar: "/images/feed-avatars/riya.webp" },
              "local-preview-akash": { id: "local-preview-akash", name: "Akash", avatar: "/images/friend-circle-previews/arjun.webp" },
              "local-preview-arjun": { id: "local-preview-arjun", name: "Arjun", avatar: "/images/friend-circle-previews/arjun.webp" },
            }, status: "kept",
          };
          const broken: PromisePost = { ...preview, id: "local-completed-promise-broken-preview", promise: "I will stop cancelling our Sunday plans.", sourceRef: undefined, status: "broken" };
          items.unshift({ type: "promise", id: preview.id, createdAt, promise: preview }, { type: "promise", id: broken.id, createdAt, promise: broken });
        }
      }
      const previews: PredictionFeedItem[] = [];
      if (showcaseMode && lifecycleSection === "upcoming") {
        const createdAt = new Date(now).toISOString();
        for (const sample of linkedPlaySamples) {
          if (kind === "all" || kind === sample.filter) {
            previews.push({
              type: "external",
              id: sample.id,
              createdAt,
              render: (isActive) => <LinkedPlayPreview sample={sample} active={isActive} />,
            });
          }
        }
      }
      if (showcaseMode && (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === 'true') && lifecycleSection === 'upcoming') {
        const createdAt = new Date(now).toISOString();
        const deadline = new Date(now + 86_400_000).toISOString();
        if (kind === 'all' || kind === 'rumours') {
          const rumour: RumourPost = {
            id: 'local-rumour-card-preview', statement: 'Someone in our group has a secret crush.',
            sourceRef: getPreviewCardSourceRef('local-rumour-card-preview'),
            poster: { id: 'local-preview-isha', name: 'Isha · preview', avatar: '/images/feed-avatars/isha.webp' },
            sourceLabel: 'Heard in the group chat', heatLabel: 'Whispers',
            createdAt, deadline, status: 'open', votes: {}, voters: {}, comments: [],
          };
          previews.push({ type: 'rumour', id: rumour.id, createdAt, rumour });
        }
        if (kind === 'all' || kind === 'custom') {
          const custom: CustomPost = {
            id: 'local-custom-card-preview', statement: 'One free weekend. Beach or mountains?',
            creator: { id: 'local-preview-priya', name: 'Priya · preview', avatar: '/images/feed-avatars/priya.webp' },
            choiceOneText: 'Beach', choiceTwoText: 'Mountains', toneLabel: 'Settle the group chat',
            scope: 'friends', createdAt, closesAt: deadline, votes: {}, voters: {},
          };
          previews.push({ type: 'custom', id: custom.id, createdAt, custom });
          const emptyCustom = { ...custom, id: 'local-custom-empty-preview', statement: 'Friday night. Karaoke or a movie?', choiceOneText: 'Karaoke', choiceTwoText: 'Movie' };
          previews.push({ type: 'custom', id: emptyCustom.id, createdAt, custom: emptyCustom });
        }
      }
      if (showcaseMode && (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === 'true') && lifecycleSection === "upcoming" && (kind === 'all' || kind === 'predictions')) {
        const createdAt = new Date(now).toISOString();
        const deadline = new Date(now + 86_400_000).toISOString();
        const poster = { id: 'local-preview-mira', name: 'Mira · preview', avatar: '/images/friend-circle-previews/mira.webp' };
        const prediction: PredictionPost = {
          id: 'local-prediction-card-preview', text: 'Arjun will cancel the Goa plan at the last minute.',
          sourceRef: getPreviewCardSourceRef('local-prediction-card-preview'),
          subject: { type: 'friend', id: 'local-preview-arjun', name: 'Arjun' },
          deadline, createdAt, poster, votes: {}, voters: {},
        };
        const deal: DealPost = {
          id: 'local-deal-card-preview', scope: 'friend',
          subject: { type: 'friend', id: 'local-preview-arjun', name: 'Arjun' },
          event: 'Arjun makes it to the gym before 7 AM.',
          winOutcome: 'I buy him breakfast.', loseOutcome: 'He buys the crew coffee.',
          resolutionDate: deadline, createdAt, creator: poster, votes: {}, voters: {},
        };
        previews.push(
          { type: 'prediction', id: prediction.id, createdAt, prediction },
          { type: 'deal', id: deal.id, createdAt, deal },
        );
      }
      if (showcaseMode && lifecycleSection === 'upcoming') {
        const createdAt = new Date(now).toISOString();
        const deadline = new Date(now + 86_400_000).toISOString();
        if (kind === 'all' || kind === 'predictions') {
          const sample = groupChatPlayCards.prediction;
          const prediction: PredictionPost = {
            id: sample.playId, text: sample.statement,
            sourceRef: getPreviewCardSourceRef(sample.playId),
            subject: { type: 'friend', id: 'local-preview-arjun', name: 'Arjun' },
            deadline, createdAt,
            poster: { id: 'local-preview-maya', name: 'Maya', avatar: '/images/feed-avatars/maya.webp' },
            votes: {}, voters: {},
          };
          previews.push({ type: 'prediction', id: prediction.id, createdAt, prediction });
        }
        if (kind === 'all' || kind === 'deals') {
          const sample = groupChatPlayCards.deal;
          const deal: DealPost = {
            id: sample.playId, scope: 'friend',
            subject: { type: 'friend', id: 'local-preview-arjun', name: 'Arjun' },
            event: sample.event, winOutcome: sample.winOutcome, loseOutcome: sample.loseOutcome,
            resolutionDate: deadline, createdAt,
            creator: { id: 'local-preview-riya', name: 'Riya', avatar: '/images/feed-avatars/riya.webp' },
            sourceRef: getPreviewCardSourceRef(sample.playId), votes: {}, voters: {},
          };
          previews.push({ type: 'deal', id: deal.id, createdAt, deal });
        }
      }
      const chatPlayIds = new Set<string>([groupChatPlayCards.prediction.playId, groupChatPlayCards.deal.playId]);
      const chatPreviews = previews.filter((item) => chatPlayIds.has(item.id));
      const otherPreviews = previews.filter((item) => !chatPlayIds.has(item.id));
      // TEMPORARY visual preview: frontend only, development only, no store writes.
      if (showcaseMode && (process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === 'true') && lifecycleSection === "upcoming" && (kind === 'all' || kind === 'promises')) {
        const preview: PromisePost = {
          id: 'local-promise-tug-preview',
          sourceRef: getPreviewCardSourceRef('local-promise-tug-preview'),
          promise: 'I will finally book our Goa tickets.',
          audience: 'crew', targetLabel: 'the crew',
          dueAt: new Date(now + 86_400_000).toISOString(),
          createdAt: new Date(now).toISOString(),
          maker: { id: 'local-preview-mira', name: 'Mira · preview', avatar: '/images/friend-circle-previews/mira.webp' },
          votes: {}, voters: {}, status: 'open',
        };
        return [...chatPreviews, { type: 'promise' as const, id: preview.id, createdAt: preview.createdAt, promise: preview }, ...otherPreviews, ...items];
      }
      return [...chatPreviews, ...otherPreviews, ...items];
    },
    [kind, lifecycleSection, now, orderedItems, showcaseMode],
  );
  const selectedItems = focusId
    ? [...activeItems, ...orderedItems].filter((item, index, all) => item.id === focusId && all.findIndex((candidate) => candidate.id === item.id) === index)
    : lifecycleSection === "needs_result" || deadlineReviewOpen
      ? deadlineReviewItems
      : activeItems;

  useEffect(() => {
    setShowDeadlineIntro(
      deadlineReviewOpen &&
        deadlineReviewItems.length > 0 &&
        deadlineIntroPreferenceLoaded &&
        !deadlineIntroHidden,
    );
  }, [
    deadlineIntroHidden,
    deadlineIntroPreferenceLoaded,
    deadlineReviewItems.length,
    deadlineReviewOpen,
  ]);

  useEffect(() => {
    onDeadlineReviewCountChange(deadlineReviewItems.length);
    if (deadlineReviewItems.length === 0 && deadlineReviewOpen && !focusId) {
      onDeadlineReviewOpenChange(false);
    }
  }, [
    deadlineReviewItems.length,
    deadlineReviewOpen,
    focusId,
    onDeadlineReviewCountChange,
    onDeadlineReviewOpenChange,
  ]);

  useEffect(() => {
    const reel = reelRef.current;
    if (!reel) return;
    setCurrentFeedIndex(0);
    reel.scrollTo({ top: 0, behavior: "auto" });
  }, [deadlineReviewOpen, lifecycleSection]);

  const displayItems = useMemo(() => {
    if (
      !visibleUploadRequest ||
      uploadDone ||
      deadlineReviewOpen ||
      lifecycleSection !== "upcoming"
    ) {
      return selectedItems;
    }

    const isRecentUploadCandidate = (item: PredictionFeedItem) =>
      Math.abs(new Date(item.createdAt).getTime() - visibleUploadRequest.nonce) <
      10_000;
    const pendingIndex = selectedItems.findIndex((item) => {
      if (!isRecentUploadCandidate(item)) return false;
      if (visibleUploadRequest.kind === "prediction") return item.type === "prediction";
      if (visibleUploadRequest.kind === "deal") return item.type === "deal";
      if (visibleUploadRequest.kind === "rumour") return item.type === "rumour";
      if (visibleUploadRequest.kind === "promise") return item.type === "promise";
      return item.type === "custom";
    });

    if (pendingIndex < 0) return selectedItems;
    return selectedItems.filter((_, index) => index !== pendingIndex);
  }, [deadlineReviewOpen, lifecycleSection, selectedItems, uploadDone, visibleUploadRequest]);

  useEffect(() => {
    if (!uploadRequest) return;

    const reel = reelRef.current;
    window.requestAnimationFrame(() => {
      setCurrentFeedIndex(0);
      if (reel) reel.scrollTo({ top: 0, behavior: "auto" });
    });

    const doneTimer = window.setTimeout(
      () => setDoneUploadNonce(uploadRequest.nonce),
      1350,
    );
    const hideTimer = window.setTimeout(() => {
      setHiddenUploadNonce(uploadRequest.nonce);
    }, 3200);

    return () => {
      window.clearTimeout(doneTimer);
      window.clearTimeout(hideTimer);
    };
  }, [uploadRequest]);

  useEffect(() => {
    if (!visibleUploadRequest) return;
    const reel = reelRef.current;
    if (!reel) return;
    reel.scrollTo({ top: 0, behavior: "auto" });
  }, [displayItems.length, visibleUploadRequest]);

  useEffect(() => {
    if (!uploadDone) return;
    const reel = reelRef.current;
    if (!reel) return;
    window.requestAnimationFrame(() => {
      reel.scrollTo({ top: 0, behavior: "auto" });
    });
  }, [uploadDone]);

  useEffect(() => {
    const reel = reelRef.current;
    if (!reel) return;

    const updateCurrentIndex = () => {
      scrollFrameRef.current = null;
      const nextIndex = Math.max(
        0,
        Math.min(
          displayItems.length - 1,
          Math.round(reel.scrollTop / Math.max(1, reel.clientHeight)),
        ),
      );
      setCurrentFeedIndex((current) =>
        current === nextIndex ? current : nextIndex,
      );
    };

    updateCurrentIndex();
    const pauseCardMotion = () => {
      if (!isFeedScrollingRef.current) {
        isFeedScrollingRef.current = true;
        reel.classList.add(
          "prediction-reel-is-scrolling",
          "truth-reel-is-scrolling",
        );
      }
      if (scrollSettleTimerRef.current !== null) {
        window.clearTimeout(scrollSettleTimerRef.current);
      }
      scrollSettleTimerRef.current = window.setTimeout(() => {
        isFeedScrollingRef.current = false;
        reel.classList.remove(
          "prediction-reel-is-scrolling",
          "truth-reel-is-scrolling",
        );
        scrollSettleTimerRef.current = null;
        updateCurrentIndex();
      }, 130);
    };

    const handleScroll = () => {
      pauseCardMotion();

      if (scrollFrameRef.current !== null) return;
      scrollFrameRef.current = window.requestAnimationFrame(updateCurrentIndex);
    };

    reel.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      reel.removeEventListener("scroll", handleScroll);
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
      }
      if (scrollSettleTimerRef.current !== null) {
        window.clearTimeout(scrollSettleTimerRef.current);
      }
      isFeedScrollingRef.current = false;
      reel.classList.remove(
        "prediction-reel-is-scrolling",
        "truth-reel-is-scrolling",
      );
    };
  }, [displayItems.length]);
  const emptyCopy =
    kind === "all"
      ? {
          title: "No drama yet",
          body: "Predictions, deals, rumours, promises, and custom cards will appear here together.",
        }
      : kind === "deals"
        ? {
            title: "No deals yet",
            body: "Make a wager and let the Circle keep score.",
          }
        : kind === "rumours"
        ? {
            title: "No rumours yet",
            body: "Start a mystery and let the room decide if they buy it.",
          }
        : kind === "promises"
          ? {
              title: "No promises yet",
              body: "Make the first public commitment and let friends hold it.",
            }
          : kind === "custom"
            ? {
                title: "No custom cards yet",
                body: "Create any two-sided prompt and let the room pick a side.",
              }
            : {
                title: "No predictions yet",
                body: "Use the plus button and make the first public call.",
              };

  const handlePullStart = (event: TouchEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest("button, [role=button], input, textarea")) {
      pullStartYRef.current = null;
      pullStartXRef.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    pullStartYRef.current = touch.clientY;
    pullStartXRef.current = touch.clientX;
    pullProgressRef.current = 0;
    setRefreshPullProgress(0);
  };

  const handlePullMove = (event: TouchEvent<HTMLDivElement>) => {
    if (refreshingLatest) return;
    const reel = reelRef.current;
    const touch = event.touches[0];
    const startY = pullStartYRef.current;
    const startX = pullStartXRef.current;
    if (!reel || !touch || startY === null || startX === null) return;

    const deltaY = touch.clientY - startY;
    const deltaX = touch.clientX - startX;
    if (Math.abs(deltaX) > Math.abs(deltaY)) return;

    const atTop = reel.scrollTop <= 2 && deltaY > 0;
    const nextProgress = atTop ? Math.min(1, deltaY / 76) : 0;
    pullProgressRef.current = nextProgress;
    setRefreshPullProgress(nextProgress);
  };

  const handlePullEnd = () => {
    const shouldRefresh = pullProgressRef.current >= 0.72;
    pullStartYRef.current = null;
    pullStartXRef.current = null;
    pullProgressRef.current = 0;
    if (shouldRefresh) {
      refreshLatestCards();
    } else {
      setRefreshPullProgress(0);
    }
  };
  return (
    <div
      ref={reelRef}
      onTouchStart={handlePullStart}
      onTouchMove={handlePullMove}
      onTouchEnd={handlePullEnd}
      onTouchCancel={handlePullEnd}
      className="prediction-reel h-full min-h-0 overflow-y-auto overflow-x-hidden px-1"
    >
      <style>{`
        .prediction-reel {
          position: relative;
          scroll-snap-type: y mandatory;
          overscroll-behavior: contain;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
          scroll-behavior: auto;
          touch-action: pan-y;
          contain: layout paint style;
        }
        .prediction-reel::-webkit-scrollbar {
          display: none;
        }
        .prediction-feed-page {
          contain: layout paint style;
          content-visibility: auto;
          contain-intrinsic-size: 100dvh;
          transform: translate3d(0,0,0);
          backface-visibility: hidden;
          touch-action: pan-y;
        }
        .prediction-feed-card-shell {
          contain: layout paint style;
          transform: translate3d(0,0,0);
          backface-visibility: hidden;
          isolation: isolate;
          touch-action: pan-y;
        }
        .prediction-feed-card-shell > article,
        .prediction-feed-card-shell > div {
          transform: translate3d(0,0,0);
          backface-visibility: hidden;
        }
        .prediction-feed-card-shell .drama-card {
          height: 100%;
          max-height: 100%;
          align-self: flex-start;
        }
        .prediction-card-content {
          touch-action: pan-y;
        }
        .drama-card .prediction-pressable {
          min-height: 58px;
          height: auto;
          padding: 12px 10px;
          font-size: 15px;
          font-weight: 800;
          line-height: 1.25;
          letter-spacing: 0;
          white-space: normal;
          overflow-wrap: anywhere;
          text-wrap: balance;
        }
        .drama-card .prediction-pressable[aria-pressed="false"] {
          background-color: color-mix(in srgb, currentColor 14%, #0b0e0c);
          border-color: color-mix(in srgb, currentColor 42%, transparent);
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), 0 5px 14px rgba(0,0,0,0.18);
        }
        .drama-card .prediction-pressable:focus-visible {
          outline: 2px solid currentColor;
          outline-offset: 3px;
        }
        .drama-card .promise-tug-rope {
          height: 22px;
        }
        .prediction-card-content,
        .drama-card-inner {
          gap: 0.75rem;
          padding-bottom: 12px;
        }
        .play-card-vote-summary {
          transform: translate3d(0, -24px, 0);
        }
        .drama-card:has(.text-card-photo) .play-card-vote-summary {
          transform: translate3d(0, -6px, 0);
        }
        .drama-card--custom .play-card-vote-summary {
          transform: translate3d(0, -40px, 0);
        }
        .drama-card--custom:has(.text-card-photo) .play-card-vote-summary {
          transform: translate3d(0, -6px, 0);
        }
        .drama-card--custom .text-card-declaration {
          transform: translate3d(0, -12px, 0);
        }
        .prediction-card-content > *,
        .drama-card-inner > * {
          margin-top: 0 !important;
          margin-bottom: 0 !important;
        }
        .prediction-card-content > .voter-rail,
        .drama-card-inner > .voter-rail {
          margin-top: 0 !important;
        }
        .prediction-card-content > .text-card-declaration,
        .drama-card-inner > .text-card-declaration {
          flex: 1 0 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          min-height: 0;
          padding-bottom: var(--declaration-panel-gap, 14px);
        }
        @media (max-height: 740px) {
          .prediction-card-content > .text-card-declaration,
          .drama-card-inner > .text-card-declaration {
            min-height: 0;
          }
        }
        .drama-card:not(.drama-card--prediction):not(.drama-card--deal) .drama-card-header {
          padding: 0.875rem;
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 1.75rem;
          background:
            radial-gradient(circle at 18% 0%, rgba(255,255,255,0.065), transparent 38%),
            linear-gradient(180deg, rgba(16,18,20,0.94), rgba(4,6,7,0.78));
          box-shadow:
            0 18px 44px rgba(0,0,0,0.3),
            inset 0 1px 0 rgba(255,255,255,0.055);
        }
        .drama-card-inner {
          overflow-x: hidden;
          overflow-y: hidden;
          overscroll-behavior: auto;
          touch-action: pan-y;
        }
        .drama-card--deal .drama-card-inner {
          overflow-y: auto;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }
        .drama-card--deal .drama-card-inner::-webkit-scrollbar {
          display: none;
        }
        .drama-card {
          touch-action: pan-y;
        }
        .drama-card--rumour .drama-comment-preview,
        .drama-card--promise .drama-comment-preview {
          min-height: 3.5rem;
          padding-top: 0.75rem;
          padding-bottom: 0.75rem;
        }
        .drama-card--rumour .drama-stats-panel {
          padding: 0.875rem;
        }
        .drama-card-inner > * {
          flex-shrink: 0;
        }
        .drama-card-inner > .text-card-photo {
          flex-shrink: 1;
        }
        .drama-card--deal .drama-card-inner > .text-card-declaration {
          flex: 1 0 auto;
          overflow: visible;
          justify-content: safe center;
        }
        .drama-card--deal .drama-stats-panel {
          padding: 0;
          border: 0;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
        }
        .pop-prediction-card {
          transform: translate3d(0,0,0);
          backface-visibility: hidden;
        }
        .prediction-comments-modal {
          animation: predictionCommentsSlideUp 260ms cubic-bezier(0.22,1,0.36,1) both;
          transform-origin: bottom center;
        }
        .voter-results-pop {
          animation: voterResultsIn 220ms cubic-bezier(0.22,1,0.36,1) both;
        }
        .voter-first-pop {
          animation: voterFirstIn 460ms cubic-bezier(0.22,1,0.36,1) both;
          transform-origin: center bottom;
        }
        .prediction-pressable[data-vote-removed="true"] {
          animation: voteRemovedPop 560ms cubic-bezier(0.22,1,0.36,1) both !important;
          border-color: rgba(103,232,249,0.54) !important;
          background:
            radial-gradient(circle at 50% 42%, rgba(103,232,249,0.28), transparent 58%),
            linear-gradient(135deg, rgba(56,189,248,0.22), rgba(251,113,133,0.14)) !important;
          color: white !important;
        }
        @keyframes voterResultsIn {
          from { opacity: 0; transform: translate3d(0,10px,0) scale(0.97); }
          to { opacity: 1; transform: translate3d(0,0,0) scale(1); }
        }
        @keyframes voterFirstIn {
          0% { opacity: 0; transform: translate3d(0,24px,0) rotate(-1.5deg) scale(0.92); }
          58% { opacity: 1; transform: translate3d(0,-4px,0) rotate(0.7deg) scale(1.02); }
          78% { transform: translate3d(0,1px,0) rotate(-0.25deg) scale(0.995); }
          100% { opacity: 1; transform: translate3d(0,0,0) rotate(0) scale(1); }
        }
        @keyframes voteRemovedPop {
          0% { opacity: 1; transform: translate3d(0,0,0) scale(1); }
          24% { transform: translate3d(0,-4px,0) scale(1.045) rotate(-1deg); }
          52% { opacity: 0.92; transform: translate3d(0,2px,0) scale(0.97) rotate(1deg); }
          76% { opacity: 0.7; transform: translate3d(0,0,0) scale(1.01); }
          100% { opacity: 1; transform: translate3d(0,0,0) scale(1); }
        }
        @keyframes predictionCommentsSlideUp {
          from {
            opacity: 0;
            transform: translate3d(0,26px,0) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translate3d(0,0,0) scale(1);
          }
        }
        .prediction-tug-happens,
        .prediction-tug-wont {
          flex: 1 1 50%;
          min-width: 8%;
          will-change: transform, opacity;
        }
        .prediction-tug-frozen {
          flex: 1 1 0%;
          min-width: 8%;
          animation: none !important;
          transform: none !important;
          will-change: auto;
        }
        .prediction-tug-happens {
          transform-origin: left center;
          animation: predictionTugHappens 3s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .prediction-tug-wont {
          transform-origin: right center;
          animation: predictionTugWont 3s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .stake-tug-happens,
        .stake-tug-wont {
          transition: flex-grow 500ms cubic-bezier(0.22,1,0.36,1);
          will-change: transform, opacity;
        }
        .stake-tug-happens {
          transform-origin: left center;
          animation: stakeTugHappens 3.4s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .stake-tug-wont {
          transform-origin: right center;
          animation: stakeTugWont 3.4s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        @keyframes predictionTugHappens {
          0%, 100% { transform: translate3d(0,0,0) scaleX(0.92); opacity: 0.78; }
          45% { transform: translate3d(0,0,0) scaleX(1.18); opacity: 1; }
          72% { transform: translate3d(0,0,0) scaleX(0.76); opacity: 0.84; }
        }
        @keyframes predictionTugWont {
          0%, 100% { transform: translate3d(0,0,0) scaleX(1.08); opacity: 0.86; }
          45% { transform: translate3d(0,0,0) scaleX(0.82); opacity: 0.78; }
          72% { transform: translate3d(0,0,0) scaleX(1.24); opacity: 1; }
        }
        @keyframes stakeTugHappens {
          0%, 100% { transform: translate3d(0,0,0) scaleX(0.94); opacity: 0.72; }
          46% { transform: translate3d(0,0,0) scaleX(1.16); opacity: 0.96; }
          74% { transform: translate3d(0,0,0) scaleX(0.8); opacity: 0.78; }
        }
        @keyframes stakeTugWont {
          0%, 100% { transform: translate3d(0,0,0) scaleX(1.06); opacity: 0.82; }
          46% { transform: translate3d(0,0,0) scaleX(0.84); opacity: 0.74; }
          74% { transform: translate3d(0,0,0) scaleX(1.2); opacity: 0.96; }
        }
        .prediction-feed-page:not(.prediction-feed-page--active) *,
        .prediction-feed-page:not(.prediction-feed-page--active) *::before,
        .prediction-feed-page:not(.prediction-feed-page--active) *::after {
          animation-play-state: paused !important;
        }
        .drama-card-header,
        .prediction-card-header,
        .deal-card-header {
          will-change: transform, opacity;
          animation: dramaHeaderBreathe 8.4s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .prediction-card-header { animation-delay: -2.1s; }
        .deal-card-header { animation-delay: -4.2s; }
        @keyframes dramaHeaderBreathe {
          0%, 100% { transform: translate3d(0,0,0); opacity: 1; }
          50% { transform: translate3d(0,-1px,0); opacity: 0.985; }
        }
        .prediction-time-chip,
        .deal-time-chip {
          will-change: transform, opacity;
          animation: dramaTimePulse 4.8s cubic-bezier(0.22,1,0.36,1) infinite;
        }
        .deal-time-chip { animation-delay: -1.8s; }
        @keyframes dramaTimePulse {
          0%, 100% { transform: translate3d(0,0,0) scale(1); opacity: 0.88; }
          44% { transform: translate3d(0,-1px,0) scale(1.025); opacity: 1; }
        }
        .drama-card--rumour .drama-statement-panel::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(105deg, transparent 36%, rgba(103,232,249,0.13) 50%, transparent 64%);
          opacity: 0;
          transform: translate3d(-52%,0,0);
          animation: rumourScanSweep 7.6s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .rumour-source-chip {
          will-change: transform, opacity;
          animation: rumourSourceDrift 6.8s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        @keyframes rumourScanSweep {
          0%, 64%, 100% { opacity: 0; transform: translate3d(-52%,0,0); }
          16% { opacity: 0.62; }
          42% { opacity: 0.16; transform: translate3d(52%,0,0); }
        }
        @keyframes rumourSourceDrift {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.74; }
          50% { transform: translate3d(2px,-1px,0); opacity: 1; }
        }
        .drama-card--promise .drama-statement-panel::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(112deg, transparent 36%, rgba(255,255,255,0.3) 50%, transparent 64%);
          opacity: 0;
          transform: translate3d(-55%,0,0);
          animation: promiseLedgerShimmer 9s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .promise-signature-row {
          will-change: transform, opacity;
          animation: promiseSignatureSettle 7.2s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .promise-trust-tile {
          will-change: transform, opacity;
          animation: promiseTrustBalance 5.8s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .promise-trust-tile--break { animation-delay: -2.9s; }
        @keyframes promiseLedgerShimmer {
          0%, 68%, 100% { opacity: 0; transform: translate3d(-55%,0,0); }
          18% { opacity: 0.34; }
          48% { opacity: 0; transform: translate3d(55%,0,0); }
        }
        @keyframes promiseSignatureSettle {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.78; }
          50% { transform: translate3d(1px,0,0); opacity: 1; }
        }
        @keyframes promiseTrustBalance {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.88; }
          50% { transform: translate3d(0,-2px,0); opacity: 1; }
        }
        .custom-tone-chip {
          will-change: transform, opacity;
          animation: customToneNudge 6.4s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .custom-choice-rail {
          will-change: transform, opacity;
          animation: customChoiceTug 4.4s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .custom-choice-rail--one { transform-origin: right center; }
        .custom-choice-rail--two { transform-origin: left center; animation-delay: -2.2s; }
        @keyframes customToneNudge {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.88; }
          50% { transform: translate3d(0,-1px,0); opacity: 1; }
        }
        @keyframes customChoiceTug {
          0%, 100% { transform: scaleX(0.92); opacity: 0.72; }
          50% { transform: scaleX(1.04); opacity: 1; }
        }
        .deal-stake-mark {
          will-change: transform, opacity;
          animation: dealStakeNudge 5.8s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .deal-outcome-tile {
          will-change: transform, opacity;
          animation: dealOutcomeBalance 6.2s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        .deal-outcome-tile--loss { animation-delay: -3.1s; }
        .deal-watch-label {
          animation: dealWatchPulse 4.8s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        @keyframes dealStakeNudge {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.9; }
          50% { transform: translate3d(2px,0,0); opacity: 1; }
        }
        @keyframes dealOutcomeBalance {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.86; }
          50% { transform: translate3d(0,-2px,0); opacity: 1; }
        }
        @keyframes dealWatchPulse {
          0%, 100% { opacity: 0.54; }
          50% { opacity: 1; }
        }
        .voter-rail > span {
          will-change: transform, opacity;
          animation: voterRailBreathe 7.4s cubic-bezier(0.45,0,0.2,1) infinite;
        }
        @keyframes voterRailBreathe {
          0%, 100% { transform: translate3d(0,0,0); opacity: 0.88; }
          50% { transform: translate3d(2px,0,0); opacity: 1; }
        }
        .prediction-upload-strip {
          animation: predictionUploadIn 260ms cubic-bezier(0.22,1,0.36,1) both;
        }
        .prediction-upload-line {
          transform-origin: left center;
          animation: predictionUploadProgress 1.35s cubic-bezier(0.22,1,0.36,1) forwards;
        }
        @keyframes predictionUploadIn {
          from { opacity: 0; transform: translate3d(0,-10px,0) scale(0.98); }
          to { opacity: 1; transform: translate3d(0,0,0) scale(1); }
        }
        @keyframes predictionUploadProgress {
          0% { transform: scaleX(0.08); opacity: 0.78; }
          58% { transform: scaleX(0.72); opacity: 1; }
          100% { transform: scaleX(1); opacity: 1; }
        }
        .prediction-reel-is-scrolling .prediction-pressable,
        .prediction-reel-is-scrolling .prediction-verdict-icon,
        .prediction-reel-is-scrolling .prediction-verdict-winner {
          animation: none !important;
          transition-duration: 80ms !important;
        }
        .prediction-reel-is-scrolling .pop-prediction-card,
        .prediction-reel-is-scrolling .stake-tug-happens,
        .prediction-reel-is-scrolling .stake-tug-wont,
        .prediction-reel-is-scrolling .drama-card-header,
        .prediction-reel-is-scrolling .prediction-card-header,
        .prediction-reel-is-scrolling .deal-card-header,
        .prediction-reel-is-scrolling .prediction-time-chip,
        .prediction-reel-is-scrolling .deal-time-chip,
        .prediction-reel-is-scrolling .rumour-source-chip,
        .prediction-reel-is-scrolling .promise-signature-row,
        .prediction-reel-is-scrolling .promise-trust-tile,
        .prediction-reel-is-scrolling .custom-tone-chip,
        .prediction-reel-is-scrolling .custom-choice-rail,
        .prediction-reel-is-scrolling .deal-stake-mark,
        .prediction-reel-is-scrolling .deal-outcome-tile,
        .prediction-reel-is-scrolling .deal-watch-label,
        .prediction-reel-is-scrolling .voter-rail > span,
        .prediction-reel-is-scrolling .text-card-declaration > span[aria-hidden="true"],
        .prediction-reel-is-scrolling .text-card-declaration > p:first-of-type,
        .prediction-reel-is-scrolling .drama-card--rumour .drama-statement-panel::after,
        .prediction-reel-is-scrolling .drama-card--promise .drama-statement-panel::after {
          animation: none !important;
        }
        .prediction-reel-is-scrolling .prediction-pressable,
        .prediction-reel-is-scrolling .prediction-emphasis-happens,
        .prediction-reel-is-scrolling .prediction-emphasis-wont {
          box-shadow: none !important;
        }
        .prediction-verdict-card::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          border: 1px solid rgba(187,247,208,0.12);
          opacity: 0.72;
          pointer-events: none;
        }
        .prediction-verdict-icon {
          animation: predictionVerdictIconPulse 3.6s ease-in-out infinite;
        }
        .prediction-verdict-winner {
          text-shadow:
            0 0 16px rgba(74,222,128,0.24),
            0 8px 22px rgba(0,0,0,0.32);
          animation: predictionVerdictWinnerPop 3.8s ease-in-out infinite;
        }
        @keyframes predictionVerdictIconPulse {
          0%, 100% { transform: translate3d(0,0,0) scale(1); opacity: 0.9; }
          50% { transform: translate3d(0,-1px,0) scale(1.045); opacity: 1; }
        }
        @keyframes predictionVerdictWinnerPop {
          0%, 100% { opacity: 0.88; transform: translate3d(0,0,0) scale(1); }
          45% { opacity: 1; transform: translate3d(0,-1px,0) scale(1.018); }
        }
        .prediction-pressable {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          transform: translate3d(0,0,0) scale(1);
          transition:
            transform 180ms cubic-bezier(0.22,1,0.36,1),
            border-color 220ms ease,
            background 220ms ease,
            opacity 180ms ease;
          will-change: transform, opacity;
          touch-action: manipulation;
          -webkit-tap-highlight-color: transparent;
        }
        .prediction-pressable:active {
          transform: translate3d(0,1px,0) scale(0.965);
          transition-duration: 80ms;
        }
        .prediction-emphasis-happens {
          box-shadow:
            0 10px 26px rgba(74,222,128,0.06),
            inset 0 1px 0 rgba(255,255,255,0.08),
            inset 0 0 0 1px rgba(134,239,172,0.08);
        }
        .prediction-emphasis-wont {
          box-shadow:
            0 10px 26px rgba(251,113,133,0.045),
            inset 0 1px 0 rgba(255,255,255,0.08),
            inset 0 0 0 1px rgba(253,164,175,0.07);
        }
        .prediction-feed-page--active .text-card-declaration > span[aria-hidden="true"] {
          animation: playDeclarationSettle 210ms cubic-bezier(0.23,1,0.32,1) both;
        }
        .prediction-feed-page--active .text-card-declaration > p:first-of-type {
          animation: playDeclarationSettle 260ms cubic-bezier(0.23,1,0.32,1) 35ms both;
        }
        @keyframes playDeclarationSettle {
          from { opacity: 0.86; transform: translate3d(0,5px,0); }
          to { opacity: 1; transform: translate3d(0,0,0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .pop-prediction-card,
          .prediction-tug-happens,
          .prediction-tug-wont,
          .stake-tug-happens,
          .stake-tug-wont,
          .drama-card-header,
          .prediction-card-header,
          .deal-card-header,
          .prediction-time-chip,
          .deal-time-chip,
          .rumour-source-chip,
          .promise-signature-row,
          .promise-trust-tile,
          .custom-tone-chip,
          .custom-choice-rail,
          .deal-stake-mark,
          .deal-outcome-tile,
          .deal-watch-label,
          .voter-rail > span,
          .drama-card--rumour .drama-statement-panel::after,
          .drama-card--promise .drama-statement-panel::after,
          .voter-first-pop,
          .prediction-pressable[data-vote-removed="true"],
          .prediction-feed-page--active .text-card-declaration > span[aria-hidden="true"],
          .prediction-feed-page--active .text-card-declaration > p:first-of-type,
          .prediction-verdict-icon,
          .prediction-verdict-winner {
            animation: none !important;
          }
        }
      `}</style>
      <div
        className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center transition-all duration-300"
        style={{
          pointerEvents: "none",
          opacity: refreshingLatest ? 1 : refreshPullProgress,
          transform: `scale(${refreshingLatest ? 1 : 0.9 + refreshPullProgress * 0.1})`,
        }}
        aria-hidden="true"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/78 text-white shadow-[0_20px_48px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl">
          <RefreshCw
            size={20}
            strokeWidth={2.2}
            className={refreshingLatest ? "animate-spin" : ""}
            style={{
              transform: refreshingLatest
                ? undefined
                : `rotate(${refreshPullProgress * 180}deg)`,
            }}
          />
        </div>
      </div>
      {visibleUploadRequest ? (
        <div className="pointer-events-none sticky left-0 right-0 top-3 z-30 mx-auto -mb-[76px] w-[calc(100%-20px)] max-w-[520px] pt-1">
          <div className="prediction-upload-strip overflow-hidden rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,rgba(18,24,19,0.94),rgba(5,7,5,0.96))] p-3 shadow-[0_18px_44px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border"
                style={{
                  borderColor: `${uploadCopy[visibleUploadRequest.kind].tone}38`,
                  background: `${uploadCopy[visibleUploadRequest.kind].tone}18`,
                  color: uploadCopy[visibleUploadRequest.kind].tone,
                }}
              >
                {uploadDone ? <Check size={17} /> : <Upload size={16} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="m-0 truncate text-[13px] font-black text-white">
                  {uploadDone
                    ? uploadCopy[visibleUploadRequest.kind].done
                    : uploadCopy[visibleUploadRequest.kind].title}
                </p>
                <p className="m-0 mt-0.5 truncate text-[11px] font-bold text-white/38">
                  {uploadDone ? "Showing latest card" : "Sending to text cards"}
                </p>
              </div>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/8">
              <div
                className="prediction-upload-line h-full rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${uploadCopy[visibleUploadRequest.kind].tone}, #ffffff)`,
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
      {displayItems.length > 0 ? (
        <>
        {displayItems.map((item, index) => (
          <section
            key={`${item.type}-${item.id}`}
            data-play-card-id={item.id}
            className={`prediction-feed-page flex h-full min-h-full snap-start snap-always items-center justify-center px-0.5 pb-1 pt-1 ${
              index === currentFeedIndex ? "prediction-feed-page--active" : ""
            }`}
          >
            <div className="prediction-feed-card-shell relative flex h-[calc(100%-4px)] max-h-[820px] min-h-[min(620px,calc(100%-4px))] w-full max-w-[720px] items-center justify-center">
              {lifecycleSection === "completed" && item.type !== "external" ? (
                <PreviewTextCardFlip
                  front={(flip) => <CompletedPlayCard item={item} onFlip={flip} />}
                  showFlipTrigger={false}
                  author={item.type === "prediction" ? item.prediction.poster : item.type === "deal" ? item.deal.creator : item.type === "rumour" ? item.rumour.poster : item.type === "promise" ? item.promise.maker : item.custom.creator}
                  category={item.type === "prediction" ? "Prediction" : item.type === "deal" ? "Deal" : item.type === "rumour" ? "Rumour" : item.type === "promise" ? "Promise" : "Custom"}
                  accent={item.type === "prediction" ? "#8be7a5" : item.type === "deal" ? "#85d6f5" : item.type === "rumour" ? "#ff9fac" : item.type === "promise" ? "#d1a6ff" : "#f3d783"}
                  statement={item.type === "prediction" ? item.prediction.text : item.type === "deal" ? item.deal.event : item.type === "rumour" ? item.rumour.statement : item.type === "promise" ? item.promise.promise : item.custom.statement}
                  cardId={item.id}
                  sourceKind={item.id === "local-completed-promise-preview" ? "post" : undefined}
                  sourceCaption={item.id === "local-completed-promise-preview" ? "Same crew. Goa next. Who is finally booking the tickets?" : undefined}
                  photoUrl={item.type === "prediction" ? item.prediction.photoUrl : item.type === "deal" ? item.deal.photoUrl : item.type === "rumour" ? item.rumour.photoUrl : item.type === "promise" ? item.promise.photoUrl : item.custom.photoUrl}
                  sourceRef={item.type === "prediction" ? item.prediction.sourceRef : item.type === "deal" ? item.deal.sourceRef : item.type === "rumour" ? item.rumour.sourceRef : item.type === "promise" ? item.promise.sourceRef : item.custom.sourceRef}
                  createdAt={item.createdAt}
                  comments={(item.type === "prediction" ? item.prediction.comments : item.type === "deal" ? item.deal.comments : item.type === "rumour" ? item.rumour.comments : item.type === "promise" ? item.promise.comments : item.custom.comments || [])?.map((comment) => ({ id: comment.id, text: comment.text, author: comment.commenter }))}
                  voters={Object.values(item.type === "prediction" ? item.prediction.voters : item.type === "deal" ? item.deal.voters : item.type === "rumour" ? item.rumour.voters : item.type === "promise" ? item.promise.voters : item.custom.voters)}
                  votes={item.type === "prediction" ? item.prediction.votes : item.type === "deal" ? item.deal.votes : item.type === "rumour" ? item.rumour.votes : item.type === "promise" ? item.promise.votes : item.custom.votes}
                />
              ) : item.type === "external" ? (
                item.render(index === currentFeedIndex, false)
              ) : item.type === "prediction" ? (
                (item.id === 'local-prediction-card-preview' || item.id === groupChatPlayCards.prediction.playId) ? (
                  <div className="h-full w-full">
                    <PreviewTextCardFlip
                      front={<PredictionCard prediction={item.prediction} isHappenedAlready={false} />}
                      author={item.prediction.poster}
                      category="Prediction"
                      accent="#4ade80"
                      statement={item.prediction.text}
                      cardId={item.id}
                      sourceRef={item.prediction.sourceRef}
                      sourceKind={item.id === 'local-prediction-card-preview' ? 'story' : undefined}
                      sourceCaption={getPreviewCardSource(item.id)?.body ?? 'Goa plan? I am definitely coming this time.'}
                    />
                  </div>
                ) : isPredictionPreview(item.id) ? (
                  <div className="h-full w-full"><PreviewTextCardFlip front={<PredictionCard prediction={item.prediction} isHappenedAlready={false} />} author={item.prediction.poster} category="Prediction" accent="#4ade80" statement={item.prediction.text} cardId={item.id} sourceKind="story" sourceRef={item.prediction.sourceRef} /></div>
                ) : <PreviewTextCardFlip
                  front={<PredictionCard prediction={item.prediction} isHappenedAlready={lifecycleSection === "needs_result" || deadlineReviewOpen || isNeedsResultItem(item, now)} />}
                  author={item.prediction.poster} category="Prediction" accent="#4ade80" statement={item.prediction.text} cardId={item.id}
                  photoUrl={item.prediction.photoUrl} sourceRef={item.prediction.sourceRef} createdAt={item.prediction.createdAt}
                  comments={(item.prediction.comments || []).map((comment) => ({ id: comment.id, text: comment.text, author: comment.commenter }))}
                  voters={Object.values(item.prediction.voters)} votes={item.prediction.votes} voteValues={["happens", "wont"]}
                  onPostComment={async (text) => { await apiFetch(`/api/drama/${encodeURIComponent(item.id)}/update`, { method: "POST", body: JSON.stringify({ action: "comment", text }) }); await loadDramaFeed(); }}
                />
              ) : item.type === "deal" ? (
                isDealPreview(item.id) ? (
                  <div className="h-full w-full">
                    <PreviewTextCardFlip front={<DealCard deal={item.deal} isHappenedAlready={false} />} author={item.deal.creator} category="Deal" accent="#7dd3fc" statement={item.deal.event} cardId={item.id} sourceRef={item.deal.sourceRef} />
                  </div>
                ) : <PreviewTextCardFlip
                  front={<DealCard deal={item.deal} isHappenedAlready={lifecycleSection === "needs_result" || deadlineReviewOpen || isNeedsResultItem(item, now)} />}
                  author={item.deal.creator} category="Deal" accent="#7dd3fc" statement={item.deal.event} cardId={item.id}
                  photoUrl={item.deal.photoUrl} sourceRef={item.deal.sourceRef} createdAt={item.deal.createdAt}
                  comments={(item.deal.comments || []).map((comment) => ({ id: comment.id, text: comment.text, author: comment.commenter }))}
                  voters={Object.values(item.deal.voters)} votes={item.deal.votes} voteValues={["happens", "wont"]}
                  onPostComment={async (text) => { await apiFetch(`/api/drama/${encodeURIComponent(item.id)}/update`, { method: "POST", body: JSON.stringify({ action: "comment", text }) }); await loadDramaFeed(); }}
                />
              ) : item.type === "rumour" ? (
                <div className="h-full w-full">{item.id.includes("preview") ? <PreviewTextCardFlip front={<RumourCard rumour={item.rumour} />} author={item.rumour.poster} category="Rumour" accent="#fb7185" statement={item.rumour.statement} cardId={item.id} /> : <PreviewTextCardFlip
                  front={<RumourCard rumour={item.rumour} isHappenedAlready={lifecycleSection === "needs_result" || deadlineReviewOpen || isNeedsResultItem(item, now)} />}
                  author={item.rumour.poster} category="Rumour" accent="#fb7185" statement={item.rumour.statement} cardId={item.id}
                  photoUrl={item.rumour.photoUrl} sourceRef={item.rumour.sourceRef} createdAt={item.rumour.createdAt}
                  comments={(item.rumour.comments || []).map((comment) => ({ id: comment.id, text: comment.text, author: comment.commenter }))}
                  voters={Object.values(item.rumour.voters)} votes={item.rumour.votes} voteValues={["believe", "cap"]}
                  onPostComment={async (text) => { await apiFetch(`/api/drama/${encodeURIComponent(item.id)}/update`, { method: "POST", body: JSON.stringify({ action: "comment", text }) }); await loadDramaFeed(); }}
                />}</div>
              ) : item.type === "promise" ? (
                item.id === 'local-promise-tug-preview' ? (
                  <div className="h-full w-full">
                    <PreviewTextCardFlip
                      front={<PromiseCard promise={item.promise} isHappenedAlready={false} />}
                      author={item.promise.maker}
                      category="Promise"
                      accent="#c4b5fd"
                      statement={item.promise.promise}
                      cardId={item.id}
                      sourceKind="post"
                      sourceCaption={getPreviewCardSource(item.id)?.body ?? 'Same crew. Goa next. Who is finally booking the tickets?'}
                    />
                  </div>
                ) : <PreviewTextCardFlip
                  front={<PromiseCard promise={item.promise} isHappenedAlready={lifecycleSection === "needs_result" || deadlineReviewOpen || isNeedsResultItem(item, now)} />}
                  author={item.promise.maker} category="Promise" accent="#c4b5fd" statement={item.promise.promise} cardId={item.id}
                  photoUrl={item.promise.photoUrl} sourceRef={item.promise.sourceRef} createdAt={item.promise.createdAt}
                  comments={(item.promise.comments || []).map((comment) => ({ id: comment.id, text: comment.text, author: comment.commenter }))}
                  voters={Object.values(item.promise.voters)} votes={item.promise.votes} voteValues={["keep", "break"]}
                  onPostComment={async (text) => { await apiFetch(`/api/drama/${encodeURIComponent(item.id)}/update`, { method: "POST", body: JSON.stringify({ action: "comment", text }) }); await loadDramaFeed(); }}
                />
              ) : (
                <div className="h-full w-full">{item.id.includes("preview") ? <PreviewTextCardFlip front={<CustomCard custom={item.custom} />} author={item.custom.creator} category="Custom" accent="#facc15" statement={item.custom.statement} cardId={item.id} /> : <PreviewTextCardFlip
                  front={<CustomCard custom={item.custom} />}
                  author={item.custom.creator} category="Custom" accent="#facc15" statement={item.custom.statement} cardId={item.id}
                  photoUrl={item.custom.photoUrl} sourceRef={item.custom.sourceRef} createdAt={item.custom.createdAt}
                  comments={(item.custom.comments || []).map((comment) => ({ id: comment.id, text: comment.text, author: comment.commenter }))}
                  voters={Object.values(item.custom.voters)} votes={item.custom.votes} voteValues={["choiceOne", "choiceTwo"]}
                  voteLabelsOverride={[item.custom.choiceOneText, item.custom.choiceTwoText]}
                  onPostComment={async (text) => { await apiFetch(`/api/drama/${encodeURIComponent(item.id)}/update`, { method: "POST", body: JSON.stringify({ action: "comment", text }) }); await loadDramaFeed(); }}
                />}</div>
              )}
            </div>
          </section>
        ))}
        <PlayReelEnd detail="New cards from your friends will appear here." />
        </>
      ) : (
        <section className="flex h-full min-h-full snap-start snap-always items-center justify-center py-4">
          <div className="flex min-h-[55dvh] w-full max-w-[520px] flex-col items-center justify-center rounded-[32px] border border-white/10 bg-white/[0.035] px-6 text-center">
            {refreshingLatest ? (
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-white/15 bg-black/78 text-white shadow-[0_20px_48px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.14)]">
                <RefreshCw size={20} strokeWidth={2.2} className="animate-spin" />
              </div>
            ) : (
              <Sparkles size={34} className="mb-3 text-[#86efac]" />
            )}
            <p className="m-0 text-lg font-black text-white">
              {emptyCopy.title}
            </p>
            <p className="m-0 mt-2 text-sm font-bold text-white/35">
              {emptyCopy.body}
            </p>
          </div>
        </section>
      )}
      {showDeadlineIntro && displayItems.length > 0 ? (
        <div className="pointer-events-none absolute inset-x-3 top-5 z-40 flex justify-center sm:inset-x-6">
          <div className="pointer-events-auto w-full max-w-[720px]">
            <DeadlineReviewPrompt
              item={deadlineReviewItems[0]!}
              now={now}
              onClose={() => setShowDeadlineIntro(false)}
              onDontShowAgain={(checked) => {
                setDeadlineIntroHidden(checked);
                if (checked) {
                  window.localStorage.setItem(DEADLINE_REVIEW_INTRO_KEY, "1");
                  setShowDeadlineIntro(false);
                }
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
