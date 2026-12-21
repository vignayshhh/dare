"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  Heart,
  Inbox,
  MessageCircle,
  Sparkles,
  Target,
  UserPlus,
} from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import { AlertEntity, type AlertType } from "@/backend/domain/entities/Alert";
import { useAlertStore } from "@/stores/useAlertStore";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useCirclesStore } from "@/stores/useCirclesStore";
import { useActivityStore } from "@/stores/useActivityStore";
import {
  chatInviteService,
  type ChatInvite,
} from "@/middleware/services/chat-invite.service";
import "./activity-cinematic.css";
import { PlayResponseScreen } from "./PlayResponseScreen";
import { TruthAnswerScreen } from "./TruthAnswerScreen";
import { DareResponseScreen } from "./DareResponseScreen";

/**
 * Activity is deliberately a presentation shell.  Canonical Play task queries
 * arrive through `playItems` while the legacy alert store keeps Social useful
 * during the staged backend migration.  This lets the shell replace Alerts
 * and the old received-Dares destination without treating notifications as
 * the source of truth for unfinished tasks.
 */
export type ActivitySection = "social" | "play";
export type ActivityDirection = "received" | "sent";

export type ActivityPlayKind =
  | "all"
  | "dare"
  | "truth"
  | "prediction"
  | "deal"
  | "promise";

export type ActivityPlayStatus =
  | "needs_you"
  | "in_progress"
  | "attention"
  | "ongoing"
  | "earlier"
  | "completed";

export type ActivityPlayItem = {
  key: string;
  kind: Exclude<ActivityPlayKind, "all">;
  interactionId: string;
  direction: ActivityDirection;
  status: ActivityPlayStatus;
  title: string;
  detail?: string;
  actorName?: string;
  actorAvatar?: string;
  actorId?: string;
  updatedAt: string;
  unread?: boolean;
  progress?: { accepted: number; total: number; declined?: number };
  actionLabel?: string;
  chatMessageId?: string;
};

export type ActivityInitialSelection = {
  section?: ActivitySection;
  direction?: ActivityDirection;
  kind?: ActivityPlayKind;
};

export type ActivityScreenProps = {
  isActive?: boolean;
  initialSelection?: ActivityInitialSelection;
  /** Current Circle canonical items.  Parent/store will replace temporary [] with the summary RPC. */
  playItems?: ActivityPlayItem[];
  onBack: () => void;
  onOpenInteraction: (
    kind: string,
    id: string,
    direction: ActivityDirection,
    chatMessageId?: string,
  ) => void;
  onOpenChat: (conversationId: string) => void;
  onOpenStory?: (storyId: string) => void;
  onAcceptInvitation?: (invite: ChatInvite) => Promise<void> | void;
  onRejectInvitation?: (invite: ChatInvite) => Promise<void> | void;
};

const PLAY_KINDS: Array<{ id: ActivityPlayKind; label: string }> = [
  { id: "all", label: "All types" },
  { id: "dare", label: "Dares" },
  { id: "truth", label: "Truths" },
  { id: "prediction", label: "Predictions" },
  { id: "deal", label: "Deals" },
  { id: "promise", label: "Promises" },
];

const SOCIAL_PLAY_ALERT_TYPES = new Set<AlertType>([
  "DARE_RECEIVED",
  "DARE_ACCEPTED",
  "DARE_COMPLETED",
  "DARE_PROOF_SUBMITTED",
  "DARE_REFUSED",
  "DARE_APPROVED",
  "DARE_REJECTED",
  "TRUTH_RECEIVED",
  "TRUTH_ANSWERED",
  "TRUTH_REFUSED",
  "TRUTH_COMPLETED",
]);

const GLOBAL_SOCIAL_ALERT_TYPES = new Set<AlertType>([
  "FRIEND_REQUEST",
  "FRIEND_ACCEPTED",
  "FRIENDSHIP_ESTABLISHED",
]);

function mockActivityDate(now: number, minutesAgo: number) {
  return new Date(now - minutesAgo * 60_000).toISOString();
}

function createMockSocialAlerts(userId: string, now: number): AlertEntity[] {
  const items: Array<{ type: AlertType; message: string; minutesAgo: number }> = [
    { type: "FRIEND_REQUEST", message: "Mira wants to be close friends", minutesAgo: 2 },
    { type: "POST_LIKED", message: "Rohan multiliked your late-night photo", minutesAgo: 7 },
    { type: "COMMENT_REPLY", message: "Zoya replied to your comment", minutesAgo: 14 },
    { type: "STORY_REACTION", message: "Aanya reacted to your story", minutesAgo: 28 },
    { type: "STORY_REPLY", message: "Arjun sent an opinion on your story", minutesAgo: 46 },
    { type: "MESSAGE_RECEIVED", message: "Isha sent you a new message", minutesAgo: 73 },
    { type: "EVENT_INVITATION", message: "You were invited to Friday night plans", minutesAgo: 132 },
    { type: "SYSTEM_NOTIFICATION", message: "Your Circle recap is ready", minutesAgo: 245 },
  ];
  return items.map((item, index) => AlertEntity.create({
    id: `mock-social-${index}`,
    userId,
    type: item.type,
    entityId: `mock-social-entity-${index}`,
    actorId: `mock-social-actor-${index}`,
    message: item.message,
    metadata: { mock: true },
    isRead: index > 3,
    createdAt: mockActivityDate(now, item.minutesAgo),
    updatedAt: mockActivityDate(now, item.minutesAgo),
  }));
}

function createMockPlayItems(now: number): ActivityPlayItem[] {
  const received: ActivityPlayItem[] = [
    { key: "mock-play-received-dare", kind: "dare", interactionId: "mock-dare", direction: "received", status: "needs_you", title: "Rohan dared you to sing the chorus in public", detail: "Accept or pass", actorName: "Rohan", updatedAt: mockActivityDate(now, 4), unread: true, actionLabel: "Respond" },
    { key: "mock-play-received-truth", kind: "truth", interactionId: "mock-truth", direction: "received", status: "needs_you", title: "Aanya asked you a truth", detail: "What is your most chaotic habit?", actorName: "Aanya", updatedAt: mockActivityDate(now, 11), unread: true, actionLabel: "Answer" },
    { key: "mock-play-received-prediction", kind: "prediction", interactionId: "mock-prediction", direction: "received", status: "in_progress", title: "Friends predicted you will text your ex", detail: "Voting closes tonight", actorName: "Mira", updatedAt: mockActivityDate(now, 38), unread: false, actionLabel: "View" },
    { key: "mock-play-received-deal", kind: "deal", interactionId: "mock-deal", direction: "received", status: "attention", title: "Zoya wants to settle your coffee deal", detail: "Confirm what happened", actorName: "Zoya", updatedAt: mockActivityDate(now, 81), unread: true, actionLabel: "Confirm" },
    { key: "mock-play-received-promise", kind: "promise", interactionId: "mock-promise", direction: "received", status: "in_progress", title: "Isha made a promise to the group", detail: "No ordering food after 2 AM", actorName: "Isha", updatedAt: mockActivityDate(now, 156), unread: false, actionLabel: "Vote" },
    { key: "mock-play-received-completed", kind: "truth", interactionId: "mock-completed-truth", direction: "received", status: "completed", title: "You answered Aanya's truth", detail: "Your answer is in the group", actorName: "Aanya", updatedAt: mockActivityDate(now, 320), unread: false },
  ];
  const sent: ActivityPlayItem[] = [
    { key: "mock-play-sent-dare", kind: "dare", interactionId: "mock-sent-dare", direction: "sent", status: "attention", title: "Arjun completed your dare", detail: "Proof is ready", actorName: "Arjun", updatedAt: mockActivityDate(now, 9), unread: true, actionLabel: "Watch" },
    { key: "mock-play-sent-truth", kind: "truth", interactionId: "mock-sent-truth", direction: "sent", status: "attention", title: "Mira answered your truth", detail: "Her answer is ready to reveal", actorName: "Mira", updatedAt: mockActivityDate(now, 24), unread: true, actionLabel: "Reveal" },
    { key: "mock-play-sent-prediction", kind: "prediction", interactionId: "mock-sent-prediction", direction: "sent", status: "ongoing", title: "Your prediction has 7 votes", detail: "The group is split 4–3", updatedAt: mockActivityDate(now, 51), unread: false, progress: { accepted: 7, total: 9 }, actionLabel: "View" },
    { key: "mock-play-sent-deal", kind: "deal", interactionId: "mock-sent-deal", direction: "sent", status: "ongoing", title: "Your deal with Rohan ends tomorrow", detail: "Seven gym days. No excuses.", actorName: "Rohan", updatedAt: mockActivityDate(now, 118), unread: false, actionLabel: "Open" },
    { key: "mock-play-sent-promise", kind: "promise", interactionId: "mock-sent-promise", direction: "sent", status: "completed", title: "Your promise was kept", detail: "The final group vote is in", updatedAt: mockActivityDate(now, 320), unread: false, actionLabel: "Results" },
  ];
  return [...received, ...sent];
}

function relativeTime(value: string) {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - parsed) / 60_000));
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(parsed));
}

function activityAlertCircleId(alert: AlertEntity): string | null {
  const value = alert.metadata?.circleId ?? alert.metadata?.circle_id;
  return typeof value === "string" && value ? value : null;
}

function activityAlertDirection(alert: AlertEntity): ActivityDirection {
  const explicit = alert.metadata?.direction;
  if (explicit === "sent" || explicit === "received") return explicit;
  return ["DARE_ACCEPTED", "DARE_COMPLETED", "DARE_REFUSED", "TRUTH_ANSWERED", "TRUTH_REFUSED"].includes(alert.type)
    ? "sent"
    : "received";
}

function activityAlertKind(alert: AlertEntity): ActivityPlayKind {
  const kind = alert.metadata?.interactionKind;
  if (["dare", "truth", "prediction", "deal", "promise"].includes(kind)) return kind;
  if (alert.type.startsWith("DARE_")) return "dare";
  if (alert.type.startsWith("TRUTH_")) return "truth";
  return "all";
}

function activityAlertStatus(alert: AlertEntity): ActivityPlayStatus {
  if (["DARE_RECEIVED", "TRUTH_RECEIVED"].includes(alert.type)) return "needs_you";
  if (["DARE_ACCEPTED"].includes(alert.type)) return "in_progress";
  if (["DARE_COMPLETED", "DARE_PROOF_SUBMITTED", "TRUTH_ANSWERED", "TRUTH_COMPLETED"].includes(alert.type)) return "attention";
  return "earlier";
}

function circleMatches(alert: AlertEntity, activeCircleId?: string | null) {
  if (GLOBAL_SOCIAL_ALERT_TYPES.has(alert.type)) return true;
  const circleId = activityAlertCircleId(alert);
  return Boolean(activeCircleId && circleId === activeCircleId);
}

function StatusIcon({ kind }: { kind: ActivityPlayKind }) {
  if (kind === "dare") return <Target size={16} />;
  if (kind === "truth") return <CircleDot size={16} />;
  if (kind === "deal" || kind === "promise") return <CheckCircle2 size={16} />;
  return <Sparkles size={16} />;
}

function socialAlertPresentation(type: AlertType) {
  if (type.startsWith("FRIEND")) return "Friends";
  if (type.startsWith("EVENT")) return "Plans";
  if (type === "POST_LIKED") return "Multilike";
  if (type === "COMMENT_RECEIVED" || type === "COMMENT_REPLY") return "Comments";
  if (type === "STORY_REACTION" || type === "STORY_REPLY") return "Stories";
  if (type === "MESSAGE_RECEIVED") return "Messages";
  return "DARE";
}

function SocialAlertIcon({ type }: { type: AlertType }) {
  if (type.startsWith("FRIEND")) return <UserPlus size={17} />;
  if (type.startsWith("EVENT")) return <CalendarDays size={17} />;
  if (type === "MESSAGE_RECEIVED" || type === "COMMENT_RECEIVED" || type === "COMMENT_REPLY" || type === "STORY_REPLY") return <MessageCircle size={17} />;
  if (type === "SYSTEM_NOTIFICATION") return <Bell size={17} />;
  return <Heart size={17} />;
}

function Pill({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`activity-pill min-h-9 flex-1 rounded-[11px] px-3 py-1.5 text-[12px] font-extrabold transition-[background,color,transform] duration-200 active:scale-[0.98] ${
        active ? "bg-[#f4f5ef] text-[#11130f]" : "bg-transparent text-white/46"
      }`}
    >
      {children}
    </button>
  );
}

export function ActivityScreen({
  isActive = true,
  initialSelection,
  playItems = [],
  onBack,
  onOpenInteraction,
  onOpenChat,
  onOpenStory,
  onAcceptInvitation,
  onRejectInvitation,
}: ActivityScreenProps) {
  const user = useAuthStore((state) => state.user);
  const activeCircleId = useCirclesStore((state) => state.activeId);
  const alerts = useAlertStore((state) => state.alerts);
  const loadAlerts = useAlertStore((state) => state.loadAlerts);
  const markAsRead = useAlertStore((state) => state.markAsRead);
  const activitySocial = useActivityStore((state) => state.social);
  const activityPlay = useActivityStore((state) => state.play);
  const loadActivity = useActivityStore((state) => state.load);
  const markActivityRead = useActivityStore((state) => state.markRead);
  const [section, setSection] = useState<ActivitySection>(initialSelection?.section ?? "social");
  const [direction, setDirection] = useState<ActivityDirection>(initialSelection?.direction ?? "received");
  const [kind, setKind] = useState<ActivityPlayKind>(initialSelection?.kind ?? "all");
  const [showKinds, setShowKinds] = useState(false);
  const [responseItem, setResponseItem] = useState<ActivityPlayItem | null>(null);
  const [completedMockItems, setCompletedMockItems] = useState<string[]>([]);
  const [invites, setInvites] = useState<ChatInvite[]>([]);
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);
  const screenRef = useRef<HTMLElement>(null);
  const mockNow = useMemo(() => Date.now(), []);
  const showcaseMode = useShowcaseMode();
  const mockSocialAlerts = useMemo(
    () => showcaseMode && process.env.NODE_ENV === "development" ? createMockSocialAlerts(user?.id || "mock-user", mockNow) : [],
    [mockNow, user?.id, showcaseMode],
  );
  const mockPlayItems = useMemo(
    () => showcaseMode && process.env.NODE_ENV === "development" ? createMockPlayItems(mockNow) : [],
    [mockNow, showcaseMode],
  );

  useEffect(() => {
    if (!isActive || !user?.id) return;
    void loadAlerts(true);
  }, [isActive, loadAlerts, user?.id]);

  useEffect(() => {
    if (!isActive || !user?.id || !activeCircleId) return;
    void loadActivity(user.id, activeCircleId);
  }, [activeCircleId, isActive, loadActivity, user?.id]);

  useEffect(() => {
    if (!isActive || !user?.id) return;
    return chatInviteService.subscribeReceivedInvites(user.id, setInvites);
  }, [isActive, user?.id]);

  useEffect(() => {
    if (!initialSelection) return;
    if (initialSelection.section) setSection(initialSelection.section);
    if (initialSelection.direction) setDirection(initialSelection.direction);
    if (initialSelection.kind) setKind(initialSelection.kind);
  }, [initialSelection?.section, initialSelection?.direction, initialSelection?.kind]);

  const socialAlerts = useMemo(
    () => alerts
      .filter((alert) => !SOCIAL_PLAY_ALERT_TYPES.has(alert.type))
      .filter((alert) => circleMatches(alert, activeCircleId))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [activeCircleId, alerts],
  );

  const canonicalSocialAlerts = useMemo(() => {
    const source = activitySocial.items.length
      ? activitySocial.items.map((item) => AlertEntity.create({
      id: item.id, userId: user?.id || "", type: item.type as AlertType,
      entityId: typeof item.metadata.entityId === "string" ? item.metadata.entityId : item.id,
      actorId: item.actorId || "", message: item.message, metadata: item.metadata,
      isRead: !item.unread, createdAt: item.createdAt, updatedAt: item.createdAt,
      }))
      : socialAlerts;
    return [...source, ...mockSocialAlerts].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
    );
  }, [activitySocial.items, mockSocialAlerts, socialAlerts, user?.id]);

  const legacyPlayItems = useMemo<ActivityPlayItem[]>(
    () => alerts
      .filter((alert) => SOCIAL_PLAY_ALERT_TYPES.has(alert.type))
      .filter((alert) => circleMatches(alert, activeCircleId))
      .map((alert) => ({
        key: `alert:${alert.id}`,
        kind: activityAlertKind(alert) === "all" ? "dare" : activityAlertKind(alert) as Exclude<ActivityPlayKind, "all">,
        interactionId: alert.entityId,
        direction: activityAlertDirection(alert),
        status: activityAlertStatus(alert),
        title: alert.message || "Challenge update",
        actorName: alert.metadata?.actorName || alert.metadata?.actorUsername,
        actorAvatar: alert.metadata?.actorAvatar,
        actorId: alert.actorId,
        updatedAt: alert.updatedAt || alert.createdAt,
        unread: !alert.isRead,
        chatMessageId: typeof alert.metadata?.chatMessageId === "string" ? alert.metadata.chatMessageId : undefined,
      })),
    [activeCircleId, alerts],
  );

  const canonicalPlayItems = [
    ...(playItems.length ? playItems : activityPlay.items.length ? activityPlay.items : legacyPlayItems),
    ...mockPlayItems.map((item) => completedMockItems.includes(item.key)
      ? { ...item, status: "completed" as const, unread: false, detail: item.kind === "truth" ? "You answered · sample" : "Proof shared · sample", actionLabel: undefined }
      : item),
  ];
  const visiblePlay = useMemo(
    () => canonicalPlayItems
      .filter((item) => item.direction === direction)
      .filter((item) => kind === "all" || item.kind === kind)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    [canonicalPlayItems, direction, kind],
  );

  const groupLabel: Record<ActivityPlayStatus, string> = direction === "received"
    ? { needs_you: "Needs you", attention: "Needs you", earlier: "Needs you", in_progress: "Waiting on friends", ongoing: "Waiting on friends", completed: "Completed" }
    : { needs_you: "Needs you", attention: "Needs you", earlier: "Needs you", in_progress: "Waiting on friends", ongoing: "Waiting on friends", completed: "Completed" };

  const groupedPlay = useMemo(() => {
    const groups = new Map<string, ActivityPlayItem[]>();
    for (const item of visiblePlay) {
      const label = item.status === "earlier" && /\b(completed|answered|kept|refused|declined|passed|resolved)\b/i.test(item.title)
        ? "Completed"
        : groupLabel[item.status];
      groups.set(label, [...(groups.get(label) ?? []), item]);
    }
    const order = ["Needs you", "Waiting on friends", "Completed"];
    return order.map((label) => [label, groups.get(label) ?? []] as const).filter(([, items]) => items.length);
  }, [direction, groupLabel, visiblePlay]);

  const markSocialRead = useCallback(async () => {
    if (activeCircleId && user?.id) await markActivityRead("social");
    await Promise.all(socialAlerts.filter((alert) => !alert.isRead).map((alert) => markAsRead(alert.id)));
  }, [activeCircleId, markActivityRead, markAsRead, socialAlerts, user?.id]);

  const respondToInvite = useCallback(async (invite: ChatInvite, action: "accept" | "reject") => {
    if (!user?.id || busyInviteId) return;
    setBusyInviteId(invite.id);
    try {
      if (action === "accept") {
        if (onAcceptInvitation) await onAcceptInvitation(invite);
        else await chatInviteService.acceptInvite(invite.id, user.id);
      } else if (onRejectInvitation) {
        await onRejectInvitation(invite);
      } else {
        await chatInviteService.rejectInvite(invite.id, user.id);
      }
    } finally {
      setBusyInviteId(null);
    }
  }, [busyInviteId, onAcceptInvitation, onRejectInvitation, user?.id]);

  const pendingInvites = invites.filter((invite) => invite.status === "pending" || invite.status === "accepted");
  const unreadSocial = activitySocial.unreadCount || canonicalSocialAlerts.filter((alert) => !alert.isRead).length;
  const unreadPlay = canonicalPlayItems.filter((item) => item.unread).length;
  const totalUnread = unreadSocial + unreadPlay;

  useEffect(() => {
    screenRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [direction, kind, section]);

  if (responseItem) {
    const closeResponse = () => {
      setResponseItem(null);
      if (!responseItem.key.startsWith("mock-") && user?.id && activeCircleId) void loadActivity(user.id, activeCircleId, "play", true);
    };
    if (responseItem.key.startsWith("mock-")) return <PlayResponseScreen
      key={responseItem.key} preview kind={responseItem.kind === "truth" ? "truth" : "dare"}
      prompt={responseItem.kind === "truth" ? "What is your most chaotic habit?" : "Sing the chorus in public."}
      actorName={responseItem.actorName || "Your friend"} actorAvatar={responseItem.actorAvatar}
      onBack={closeResponse}
      onSend={async () => setCompletedMockItems((items) => items.includes(responseItem.key) ? items : [...items, responseItem.key])}
      onPass={async () => setCompletedMockItems((items) => items.includes(responseItem.key) ? items : [...items, responseItem.key])} />;
    if (responseItem.kind === "truth") return <TruthAnswerScreen truthId={responseItem.interactionId} actorName={responseItem.actorName} actorAvatar={responseItem.actorAvatar} onBack={closeResponse} />;
    return <DareResponseScreen dareId={responseItem.interactionId} actorName={responseItem.actorName} actorAvatar={responseItem.actorAvatar} onBack={closeResponse} />;
  }

  return (
    <main ref={screenRef} className="activity-screen h-dvh min-h-dvh overflow-y-auto pb-[calc(28px+var(--safe-area-bottom))] text-[#f4f5f2]">
      <style>{`
        .activity-screen {
          position: relative;
          isolation: isolate;
          font-family: var(--font-ui);
          background: #101110;
          scrollbar-width: none;
          overscroll-behavior-y: contain;
        }
        .activity-screen::-webkit-scrollbar { display: none; }
        .activity-header { box-shadow: none; }
        .activity-row {
          --activity-accent: #a5e6c5;
          position: relative;
          background: transparent;
          border: 0;
          box-shadow: none;
          animation: activityRise 320ms cubic-bezier(.22,1,.36,1) both;
          transition: transform 170ms cubic-bezier(.22,1,.36,1), background-color 180ms ease;
        }
        .activity-row::after {
          content: "";
          position: absolute;
          right: 16px;
          bottom: 0;
          left: 70px;
          height: 1px;
          background: rgba(255,255,255,.075);
        }
        .activity-row[data-unread="true"] { background: #181a18; }
        .activity-row:active { transform: scale(.99); background-color: rgba(255,255,255,.055); }
        .activity-row:focus-visible, .activity-pill:focus-visible, .activity-icon-button:focus-visible {
          outline: 2px solid rgba(255,255,255,.78);
          outline-offset: 2px;
        }
        .activity-avatar-ring {
          background: #272a27;
        }
        .activity-category { color: rgba(255,255,255,.56); }
        .activity-action {
          color: #11130f;
          background: #f4f5ef;
          box-shadow: none;
        }
        .activity-play-row .activity-action {
          position: absolute;
          top: 50%;
          right: 16px;
          margin-top: 0;
          transform: translateY(-50%);
        }
        @keyframes activityRise {
          from { opacity: 0; transform: translate3d(0,7px,0); }
          to { opacity: 1; transform: translate3d(0,0,0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .activity-row { animation: none; }
        }
      `}</style>
      <header className="activity-header sticky top-0 z-30 border-b border-white/[0.07] bg-[#101110]/95 px-4 pb-3 pt-[calc(8px+var(--safe-area-top))] backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} aria-label="Back" className="activity-icon-button grid h-10 w-10 shrink-0 place-items-center rounded-[13px] bg-white/[0.045] text-white/78 transition active:scale-95">
            <ArrowLeft size={19} strokeWidth={2.1} />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="m-0 text-[34px] font-black leading-none tracking-[-0.055em] text-white">Activity</h1>
          </div>
          <span className="min-w-8 text-center text-[14px] font-black tabular-nums text-white/88" aria-label={`${totalUnread} unread`}>{totalUnread}</span>
        </div>
        <div className="activity-primary-switch mt-6 flex rounded-[14px] bg-[#181a18] p-[3px]">
          <Pill active={section === "social"} onClick={() => setSection("social")}>
            <span className="inline-flex items-center gap-1.5">Social{unreadSocial > 0 && <span className="h-1.5 w-1.5 rounded-full bg-white/70" />}</span>
          </Pill>
          <Pill active={section === "play"} onClick={() => setSection("play")}>
            <span className="inline-flex items-center gap-1.5">Play{unreadPlay > 0 && <span className="h-1.5 w-1.5 rounded-full bg-white/70" />}</span>
          </Pill>
        </div>
        {section === "play" && (
          <div className="activity-secondary-row mt-5 flex items-center justify-between gap-3">
            <div className="activity-direction-switch" role="group" aria-label="Play direction">
              <button type="button" aria-pressed={direction === "received"} onClick={() => setDirection("received")}>Received</button>
              <button type="button" aria-pressed={direction === "sent"} onClick={() => setDirection("sent")}>Sent</button>
            </div>
            <button type="button" onClick={() => setShowKinds((current) => !current)} className="activity-icon-button ml-auto min-h-9 whitespace-nowrap rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-1.5 text-[11px] font-extrabold text-white/52 transition active:scale-[0.98]">
              {PLAY_KINDS.find((item) => item.id === kind)?.label} <ChevronRight className="ml-1 inline" size={13} />
            </button>
          </div>
        )}
        {section === "social" && (
          <div className="activity-secondary-row activity-social-row mt-5 flex items-center justify-between gap-3">
            <h2 className="m-0 text-[20px] font-extrabold leading-tight tracking-[-0.04em] text-white">From your Circle</h2>
            {unreadSocial > 0 && <button type="button" onClick={() => void markSocialRead()} className="activity-icon-button min-h-10 shrink-0 px-2 text-[12px] font-extrabold text-white/62 transition active:scale-[0.98]">Mark read</button>}
          </div>
        )}
        {section === "play" && showKinds && (
          <div className="mt-2 flex flex-wrap gap-1.5 rounded-[15px] bg-[#1a1c1a] p-2">
            {PLAY_KINDS.map((item) => <Pill key={item.id} active={kind === item.id} onClick={() => { setKind(item.id); setShowKinds(false); }}>{item.label}</Pill>)}
          </div>
        )}
      </header>

      <section className="mx-auto w-full max-w-lg pt-4">
        {section === "social" ? (
          <>
            {pendingInvites.length > 0 && (
              <div className="activity-group mb-4">
                <p className="activity-group-heading">Needs you</p>
                <div className="activity-group-list">
                  {pendingInvites.map((invite) => (
                    <article key={invite.id} className="activity-row min-h-[88px] px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar alt={invite.inviter_name || "Friend"} size="md" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-extrabold">{invite.inviter_name || "A friend"}</p>
                          <p className="mt-0.5 text-[11px] font-semibold leading-4 text-white/48">invited you into a temporary chat</p>
                          {invite.status === "pending" ? (
                            <div className="mt-2 flex gap-2">
                              <button type="button" disabled={busyInviteId === invite.id} onClick={() => void respondToInvite(invite, "accept")} className="rounded-[10px] bg-[#f4f5ef] px-3 py-2 text-[11px] font-extrabold text-[#11130f] transition active:scale-[0.98] disabled:opacity-50">Accept</button>
                              <button type="button" disabled={busyInviteId === invite.id} onClick={() => void respondToInvite(invite, "reject")} className="px-2 py-2 text-[11px] font-extrabold text-white/52 transition active:scale-[0.98] disabled:opacity-50">Decline</button>
                            </div>
                          ) : <button type="button" onClick={() => onOpenChat(invite.conversation_id)} className="mt-2 rounded-[10px] bg-[#f4f5ef] px-3 py-2 text-[11px] font-black text-[#11130f]">Open chat</button>}
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
            {canonicalSocialAlerts.length === 0 ? (
              <EmptyState icon={<Heart size={25} />} title="Your Circle is quiet" copy="Social updates, story opinion requests and invitations will show up here." />
            ) : (
              <div className="activity-group">
                <p className="activity-group-heading">Latest</p>
                <div className="activity-group-list">
                {canonicalSocialAlerts.map((alert, index) => {
                  const isStoryReply = alert.type === "STORY_REPLY";
                  const isMockAlert = alert.metadata?.mock === true;
                  const category = socialAlertPresentation(alert.type);
                  const storyId = typeof alert.metadata?.storyId === "string" ? alert.metadata.storyId : undefined;
                  const conversationId = typeof alert.metadata?.conversationId === "string" ? alert.metadata.conversationId : undefined;
                  return <button key={alert.id} type="button" onClick={() => {
                    if (isMockAlert) return;
                    if (!alert.isRead) { void markActivityRead("social", [`alert:${alert.id}`]); void markAsRead(alert.id); }
                    if (isStoryReply && conversationId) onOpenChat(conversationId);
                    else if (storyId && onOpenStory) onOpenStory(storyId);
                  }} data-unread={!alert.isRead ? "true" : undefined} className="activity-row flex min-h-[82px] w-full items-center gap-3 px-4 py-2.5 text-left" style={{ animationDelay: `${Math.min(index * 32, 224)}ms` } as CSSProperties}>
                    <span className="activity-row-icon"><SocialAlertIcon type={alert.type} /></span>
                    <span className="min-w-0 flex-1 pr-1">
                      <span className={`block min-w-0 text-[14px] leading-[1.35] tracking-[-0.012em] ${!alert.isRead ? "font-bold text-white/94" : "font-semibold text-white/78"}`}>{alert.message || "Activity update"}</span>
                      <span className="activity-category mt-0.5 block text-[11px] font-extrabold uppercase tracking-[0.09em]">{category}</span>
                    </span>
                    <span className={`shrink-0 self-start pt-1 text-[11px] font-semibold tabular-nums ${!alert.isRead ? "text-white/88" : "text-white/30"}`}>{relativeTime(alert.createdAt)}</span>
                  </button>;
                })}
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {groupedPlay.length === 0 ? <EmptyState icon={<Inbox size={25} />} title={direction === "received" ? "Nothing needs you right now" : "Nothing sent yet"} copy="Requests, answers and confirmation progress will be collected here." /> : groupedPlay.map(([label, items]) => (
              <div key={label} className="activity-group mb-4">
                <p className="activity-group-heading">{label}</p>
                <div className="activity-group-list">{items.map((item, index) => {
                  return (
                  <button key={item.key} type="button" onClick={() => { if (item.direction === "received" && (item.kind === "truth" || item.kind === "dare") && item.status !== "completed") setResponseItem(item); else if (!item.key.startsWith("mock-")) onOpenInteraction(item.kind, item.interactionId, item.direction, item.chatMessageId); }} data-kind={item.kind} data-unread={item.unread ? "true" : undefined} className="activity-row activity-play-row flex min-h-[82px] w-full items-center gap-3 px-4 py-3 text-left" style={{ animationDelay: `${Math.min(index * 38, 190)}ms` } as CSSProperties}>
                    {item.actorName ? <span className="activity-avatar-ring block h-[42px] w-[42px] shrink-0 overflow-hidden"><Avatar alt={item.actorName} size={42} src={item.actorAvatar} userId={item.actorId} /></span> : <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-[13px] bg-white/[0.07] text-white/75"><StatusIcon kind={item.kind} /></span>}
                    <span className={`min-w-0 flex-1 ${item.actionLabel ? "pr-[76px]" : "pr-1"}`}>
                      <span className="mb-0.5 flex items-center gap-2">
                        <span className="activity-kind text-[11px] font-extrabold uppercase tracking-[0.09em]">{item.kind}</span>
                        <span className={`text-[11px] font-semibold tabular-nums ${item.unread ? "text-white/88" : "text-white/30"}`}>{relativeTime(item.updatedAt)}</span>
                      </span>
                      <span className="block min-w-0">
                          <span className={`block text-[14px] leading-[1.34] tracking-[-0.014em] ${item.unread ? "font-bold text-white/94" : "font-semibold text-white/80"}`}>{item.title}</span>
                      </span>
                      {item.detail && <span className="activity-play-detail mt-1 block text-[12px] leading-[1.25] text-white/48">{item.detail}</span>}
                      {item.actionLabel && <span className="activity-action mt-1.5 inline-flex min-h-8 items-center gap-0.5 rounded-[9px] px-2.5 py-1.5 text-[11px] font-extrabold">{item.actionLabel}<ChevronRight size={12} /></span>}
                    </span>
                  </button>
                  );
                })}</div>
              </div>
            ))}
          </>
        )}
      </section>
    </main>
  );
}

function EmptyState({ icon, title, copy }: { icon: ReactNode; title: string; copy: string }) {
  return <div className="mx-4 bg-[#171917] px-5 py-9 text-left"><span className="grid h-11 w-11 place-items-center rounded-[13px] bg-white/[0.05] text-white/88">{icon}</span><p className="mt-4 text-[17px] font-extrabold tracking-[-0.02em] text-white">{title}</p><p className="mt-1.5 max-w-[280px] text-[12px] font-medium leading-5 text-white/42">{copy}</p></div>;
}
