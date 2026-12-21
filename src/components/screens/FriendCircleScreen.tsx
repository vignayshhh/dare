"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Gavel,
  Handshake,
  Heart,
  MessageCircle,
  Pencil,
  Sparkles,
  TrendingUp,
  Users,
  X,
  Zap,
  Plus,
} from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { WeekHighlightPortraits, highlightPeople } from "../ui/WeekHighlightPortraits";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useCirclesStore } from "@/stores/useCirclesStore";
import { circlesService } from "@/middleware/services/circles.service";
import { circleEventsService } from "@/middleware/services/circle-events.service";
import type { CircleEventSummary } from "@/backend/types/circleEvents";
import {
  type WeekHighlight,
  type WeekHighlightKind,
  type WeekHighlightResolution,
  useWeekHighlightsStore,
} from "@/stores/useWeekHighlightsStore";
import { usePredictionStore } from "@/stores/usePredictionStore";
import { useDealStore } from "@/stores/useDealStore";
import { useDramaStore } from "@/stores/useDramaStore";
import { loadDramaFeed } from "@/stores/dramaBackend";
import {
  type FriendsHighlight,
  useFriendsHighlightsStore,
} from "@/stores/useFriendsHighlightsStore";
import { signedUrlService } from "@/security/signedUrls";
import { CircleHomeSections } from "../circles/CircleHomeSections";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import { CircleCrewFigure } from "../circles/CircleCrewFigure";
import type { CircleTimelineItem } from "@/middleware/services/circle-timeline.service";
import "./circle-home-cinematic.css";
import "./circle-typography.css";

/* -------------------------------------------------------------------------- */
/*  Mock data — the Friend Circle is a scrapbook of one group.                */
/*  Other members + media are seeded; the signed-in user slots in as "you".   */
/* -------------------------------------------------------------------------- */

type CircleMember = {
  id: string;
  name: string;
  username: string;
  avatarUrl?: string;
  gradient: string;
  isYou?: boolean;
};

// Mock media uses the same hosts the Verdicts screen pulls from
// (images.unsplash.com / i.pravatar.cc) so it passes the app CSP.
// Gradients stay as the base layer = graceful fallback if an image fails.
const UNSPLASH = (id: string, w = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=82`;

type Tile = {
  id: string;
  kind: string; // chip label
  title: string;
  subtitle?: string;
  gradient: string;
  image: string;
  emoji: string;
  accent: string;
  reactions?: number;
};

/* Streaming-style "Dare Highlights of the Week" cards (swipeable).            */
type HighlightCard = {
  id: string;
  kind: string; // chip / genre label
  title: string; // big stylized title
  tagline: string; // small line under the title
  meta: string[]; // dot-separated meta row (year • tag • tag)
  score: string; // badge score, e.g. "8.3"
  gradient: string;
  image: string;
  accent: string;
};

const DARE_HIGHLIGHTS: HighlightCard[] = [
  {
    id: "dh-court-27",
    kind: "Friendship Court",
    title: "Court #27",
    tagline: "Who ruined the Goa trip?",
    meta: ["This week", "Court", "8 jurors"],
    score: "8.3",
    gradient:
      "radial-gradient(circle at 25% 15%,rgba(56,189,248,0.5),transparent 55%),radial-gradient(circle at 85% 80%,rgba(14,165,233,0.4),transparent 50%),linear-gradient(150deg,#0c2433,#08151f)",
    image: UNSPLASH("1521737604893-d14cc237f11d", 1100),
    accent: "#38bdf8",
  },
  {
    id: "dh-roast-4",
    kind: "Roast Jail",
    title: "Roast Jail #4",
    tagline: "Dev got absolutely cooked",
    meta: ["This week", "Roast", "live"],
    score: "9.1",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(251,113,133,0.5),transparent 55%),linear-gradient(150deg,#260f15,#150a0d)",
    image: UNSPLASH("1514525253161-7a46d19cd819", 1100),
    accent: "#fb7185",
  },
  {
    id: "dh-prediction",
    kind: "Prediction",
    title: "Called It",
    tagline: "Neha's breakup prediction landed",
    meta: ["This week", "Prediction", "67 votes"],
    score: "7.8",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(250,204,21,0.45),transparent 55%),linear-gradient(150deg,#241f06,#14110a)",
    image: UNSPLASH("1518709268805-4e9042af9f23", 1100),
    accent: "#facc15",
  },
  {
    id: "dh-truth",
    kind: "Truth Night",
    title: "Brutal Truths",
    tagline: "Nobody was safe this round",
    meta: ["This week", "Truth", "12 answers"],
    score: "8.6",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(192,132,252,0.45),transparent 55%),linear-gradient(150deg,#1c1029,#110a15)",
    image: UNSPLASH("1493225457124-a3eb161ffa5f", 1100),
    accent: "#c084fc",
  },
];

const MEMORY_WEEK: Tile = {
  id: "mem-goa",
  kind: "Trip",
  title: "Goa Trip 2024",
  subtitle: "3 days, 9 of us, zero regrets",
  gradient:
    "radial-gradient(circle at 20% 10%,rgba(251,191,36,0.5),transparent 50%),radial-gradient(circle at 80% 30%,rgba(251,113,133,0.45),transparent 50%),radial-gradient(circle at 50% 95%,rgba(56,189,248,0.42),transparent 55%),linear-gradient(160deg,#241405,#160a14)",
  image: UNSPLASH("1507525428034-b723cf961d3e", 1200),
  emoji: "🏖️",
  accent: "#fb7185",
  reactions: 128,
};

const HIGHLIGHT_MONTH: Tile = {
  id: "hlm-prediction",
  kind: "Prediction",
  title: "Called it",
  subtitle: "Neha's breakup prediction landed",
  gradient:
    "radial-gradient(circle at 30% 20%,rgba(250,204,21,0.45),transparent 55%),linear-gradient(150deg,#241f06,#14110a)",
  image: UNSPLASH("1518709268805-4e9042af9f23", 700),
  emoji: "🔮",
  accent: "#facc15",
  reactions: 67,
};

const MEMORY_MONTH: Tile = {
  id: "memm-bday",
  kind: "Birthday",
  title: "Sam turned 21",
  subtitle: "Surprise cake at midnight",
  gradient:
    "radial-gradient(circle at 70% 20%,rgba(192,132,252,0.5),transparent 55%),linear-gradient(150deg,#1e0f29,#120a16)",
  image: UNSPLASH("1530103862676-de8c9debad1d", 700),
  emoji: "🎂",
  accent: "#c084fc",
  reactions: 94,
};

const RECENT_HIGHLIGHTS: Tile[] = [
  {
    id: "rh-roast",
    kind: "Roast Jail",
    title: "Roast Jail #3",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(251,113,133,0.5),transparent 55%),linear-gradient(150deg,#260f15,#150a0d)",
    image: UNSPLASH("1514525253161-7a46d19cd819", 500),
    emoji: "🚔",
    accent: "#fb7185",
  },
  {
    id: "rh-truth",
    kind: "Truth",
    title: "Brutal truth night",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(192,132,252,0.45),transparent 55%),linear-gradient(150deg,#1c1029,#110a15)",
    image: UNSPLASH("1493225457124-a3eb161ffa5f", 500),
    emoji: "🎯",
    accent: "#c084fc",
  },
  {
    id: "rh-darren",
    kind: "Darren",
    title: "Darren roasted Dev",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(74,222,128,0.45),transparent 55%),linear-gradient(150deg,#0c2417,#0a150e)",
    image: UNSPLASH("1535378917042-10a22c95931a", 500),
    emoji: "🤖",
    accent: "#4ade80",
  },
  {
    id: "rh-court",
    kind: "Court",
    title: "Court #26",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(56,189,248,0.45),transparent 55%),linear-gradient(150deg,#0c2030,#0a1620)",
    image: UNSPLASH("1503951914875-452162b0f3f1", 500),
    emoji: "⚖️",
    accent: "#38bdf8",
  },
];

const RECENT_MEMORIES: Tile[] = [
  {
    id: "rm-cricket",
    kind: "Match",
    title: "Sunday cricket",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(74,222,128,0.5),transparent 55%),linear-gradient(150deg,#0e2410,#0b160c)",
    image: UNSPLASH("1531415074968-036ba1b575da", 500),
    emoji: "🏏",
    accent: "#4ade80",
  },
  {
    id: "rm-farewell",
    kind: "Event",
    title: "Farewell night",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(251,191,36,0.5),transparent 55%),linear-gradient(150deg,#241c05,#15110a)",
    image: UNSPLASH("1489599849927-2ee91cede3ba", 500),
    emoji: "🎓",
    accent: "#facc15",
  },
  {
    id: "rm-roadtrip",
    kind: "Trip",
    title: "Highway road trip",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(56,189,248,0.5),transparent 55%),linear-gradient(150deg,#0c1e2e,#0a141d)",
    image: UNSPLASH("1502920917128-1aa500764cbd", 500),
    emoji: "🚗",
    accent: "#38bdf8",
  },
  {
    id: "rm-night",
    kind: "Album",
    title: "Night out",
    gradient:
      "radial-gradient(circle at 30% 20%,rgba(251,113,133,0.5),transparent 55%),linear-gradient(150deg,#260f1a,#150a0f)",
    image: UNSPLASH("1492684223066-81342ee5ff30", 500),
    emoji: "🌃",
    accent: "#fb7185",
  },
];

// Memory-of-the-week auto-carousel reuses the existing memory imagery.
const MEMORY_CAROUSEL: Tile[] = [MEMORY_WEEK, ...RECENT_MEMORIES, MEMORY_MONTH];

/* -------------------------------------------------------------------------- */
/*  Small building blocks                                                     */
/* -------------------------------------------------------------------------- */

function KindChip({ label, accent }: { label: string; accent: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full border px-2.5 py-1 text-[9.5px] font-black uppercase tracking-[0.14em]"
      style={{
        borderColor: `${accent}45`,
        background: `${accent}1f`,
        color: accent,
      }}
    >
      {label}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Members modal                                                             */
/* -------------------------------------------------------------------------- */

/* -------------------------------------------------------------------------- */
/*  Main screen                                                               */
/* -------------------------------------------------------------------------- */

export function FriendCircleScreen({
  isActive = true,
  openCollectionsRequest = 0,
  onNavigateToIdentity,
  onNavigateToMembers,
  onNavigateToOwnProfile,
  onNavigateToEvents,
  onNavigateToHighlight,
  onNavigateToFriendsHighlight,
  onNavigateToPost,
  onNavigateToActivity,
}: {
  isActive?: boolean;
  openCollectionsRequest?: number;
  onNavigateToIdentity?: () => void;
  onNavigateToMembers?: () => void;
  onNavigateToOwnProfile?: () => void;
  onNavigateToEvents?: (eventId?: string) => void;
  onNavigateToHighlight?: (highlight: WeekHighlight) => void;
  onNavigateToFriendsHighlight?: (highlight: FriendsHighlight) => void;
  onNavigateToPost?: (postId: string) => void;
  onNavigateToActivity?: (item: CircleTimelineItem) => void;
}) {
  const showcaseMode = useShowcaseMode();
  const { user } = useAuthStore();
  const showCirclePicker = useCirclesStore((state) => state.showPicker);
  const reloadCircles = useCirclesStore((state) => state.load);
  const activeCircle = useCirclesStore((state) => state.circles.find((circle) => circle.id === state.activeId));
  const [glimpseIndex, setGlimpseIndex] = useState(0);
  const [circleEvents, setCircleEvents] = useState<CircleEventSummary[]>([]);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [eventsError, setEventsError] = useState("");
  const [highlightsOpen, setHighlightsOpen] = useState(false);
  const [friendsHighlightsOpen, setFriendsHighlightsOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [renameBusy, setRenameBusy] = useState(false);
  const [renameError, setRenameError] = useState("");
  const glimpseTimer = useRef<number | null>(null);

  const members = useMemo<CircleMember[]>(() => {
    const you: CircleMember = {
      id: user?.id || "you",
      name: user?.displayName || user?.username || "You",
      username: user?.username || "you",
      avatarUrl: user?.avatar,
      gradient: "linear-gradient(135deg,#4ade80,#22c55e)",
      isYou: true,
    };
    return activeCircle ? activeCircle.members.map((member) => ({
      id: member.id, name: member.name, username: member.name,
      avatarUrl: member.avatar, gradient: "linear-gradient(135deg,#a9e8cb,#4a7462)",
      isYou: member.id === user?.id,
    })) : [you];
  }, [user, activeCircle]);
  const circleName = activeCircle?.name || "Your Circle";
  const storedWeekHighlights = useWeekHighlightsStore((state) => state.highlights);
  const predictions = usePredictionStore((state) => state.predictions);
  const deals = useDealStore((state) => state.deals);
  const rumours = useDramaStore((state) => state.rumours);
  const promises = useDramaStore((state) => state.promises);
  const customs = useDramaStore((state) => state.customs);
  const weekHighlights = useMemo(() => {
    const circleId = activeCircle?.id || "preview-circle";
    return [
      ...storedWeekHighlights.filter((highlight) => highlight.circleId === activeCircle?.id).map((highlight) => {
        let resolution: WeekHighlightResolution | undefined;
        if (highlight.kind === "prediction") {
          const verdict = predictions.find((item) => item.id === highlight.sourceId)?.verdict;
          resolution = verdict === "happened" ? "prediction-happened" : verdict === "didnt" ? "prediction-didnt" : undefined;
        } else if (highlight.kind === "deal") {
          const result = deals.find((item) => item.id === highlight.sourceId)?.result;
          resolution = result === "won" ? "deal-won" : result === "lost" ? "deal-lost" : result === "progress" ? "deal-progress" : undefined;
        } else if (highlight.kind === "rumour") {
          const status = rumours.find((item) => item.id === highlight.sourceId)?.status;
          resolution = status === "confirmed" ? "rumour-confirmed" : status === "false" ? "rumour-false" : undefined;
        } else if (highlight.kind === "promise") {
          const status = promises.find((item) => item.id === highlight.sourceId)?.status;
          resolution = status === "kept" ? "promise-kept" : status === "broken" ? "promise-broken" : undefined;
        } else if (highlight.kind === "custom") {
          resolution = customs.find((item) => item.id === highlight.sourceId)?.closedAt ? "custom-closed" : undefined;
        }
        return resolution ? { ...highlight, resolution } : highlight;
      }),
      // Only real highlights are shown in the Circle.
    ];
  }, [activeCircle?.id, storedWeekHighlights, predictions, deals, rumours, promises, customs]);
  const storedFriendsHighlights = useFriendsHighlightsStore((state) => state.highlights);
  const friendsHighlights = useMemo(() => {
    return storedFriendsHighlights.filter((highlight) => highlight.circleId === activeCircle?.id && !highlight.isPreview);
  }, [activeCircle?.id, storedFriendsHighlights]);
  const canRenameCircle = Boolean(activeCircle && user?.id && activeCircle.ownerId === user.id);
  const extraMembers = Math.max(0, members.length - 4);
  const previewCrew = [
    { name: "Arjun", avatarUrl: "/images/friend-circle-previews/arjun.webp" },
    { name: "Rohan", avatarUrl: "/images/friend-circle-previews/rohan.webp" },
    { name: "Mira", avatarUrl: "/images/friend-circle-previews/mira.webp" },
    { name: "Tara", avatarUrl: "/images/friend-circle-previews/tara.webp" },
  ];
  const collageMembers = [
    ...members.slice(0, 4).map((member) => ({ ...member, isPreview: false })),
    ...(showcaseMode ? previewCrew : [])
      .slice(0, Math.max(0, 4 - members.length))
      .map((person, index) => ({
        id: `cover-preview-${index}`, name: person.name,
        avatarUrl: person.avatarUrl,
        isPreview: true,
      })),
  ];
  useEffect(() => {
    if (!isActive) return;
    const circleId = activeCircle?.id;
    setCircleEvents([]);
    setEventsError("");
    if (!circleId) { setEventsLoading(false); return; }
    setEventsLoading(true);
    let alive = true;
    void circleEventsService.list(circleId).then((items) => { if (alive) setCircleEvents(items); }).catch(() => { if (alive) setEventsError("Your events could not load. Open Events to try again."); }).finally(() => { if (alive) setEventsLoading(false); });
    return () => { alive = false; };
  }, [isActive, activeCircle?.id]);

  const saveCircleName = () => {
    const nextName = renameValue.trim();
    if (!nextName || !activeCircle || !user?.id || renameBusy || nextName === circleName) return;
    setRenameBusy(true);
    setRenameError("");
    void circlesService.manage(activeCircle.id, "rename", nextName)
      .then(() => reloadCircles(user.id))
      .then(() => setRenameOpen(false))
      .catch((error) => setRenameError(error instanceof Error ? error.message : "Could not rename this Circle."))
      .finally(() => setRenameBusy(false));
  };

  return (
    <div
      className="circle-screen circle-home-cinematic relative min-h-full w-full"
      style={{
        background: "#0d0f10",
        fontFamily:
          "var(--font-ui)",
      }}
    >
      <style>{`
        @keyframes circleFade { from { opacity: 0; } to { opacity: 1; } }
        @keyframes circleSheetUp {
          from { opacity: 0; transform: translate3d(0,28px,0) scale(0.99); }
          to { opacity: 1; transform: translate3d(0,0,0) scale(1); }
        }
        @keyframes circleFloatIn {
          from { opacity: 0; transform: translateY(16px) scale(0.985); filter: blur(6px); }
          to { opacity: 1; transform: translateY(0) scale(1); filter: blur(0); }
        }
        @keyframes circleGlimpseIn {
          0% { opacity: 0; transform: translateY(8px); filter: blur(4px); }
          18% { opacity: 1; transform: translateY(0); filter: blur(0); }
          82% { opacity: 1; transform: translateY(0); filter: blur(0); }
          100% { opacity: 0; transform: translateY(-8px); filter: blur(4px); }
        }
        @keyframes circleSweep {
          0% { transform: translateX(-130%); }
          40% { transform: translateX(130%); }
          100% { transform: translateX(130%); }
        }
        .circle-panel { animation: circleFloatIn 0.5s cubic-bezier(0.22,1,0.36,1) both; }
        .circle-shine::after {
          content: ""; position: absolute; inset: 0; pointer-events: none;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent);
          animation: circleSweep 7.5s ease-in-out infinite;
        }
        .circle-hide-scrollbar::-webkit-scrollbar { display: none; }
        .circle-hide-scrollbar { scrollbar-width: none; -ms-overflow-style: none; }
        @media (prefers-reduced-motion: reduce) {
          .circle-panel, .circle-shine::after { animation: none !important; }
        }
      `}</style>

      <div
        className="relative z-10"
        style={{
          paddingBottom: "calc(var(--safe-area-bottom) + 96px)",
        }}
      >
        {/* ============================ HEADER ============================ */}
        <header className="circle-crew-header">
          <div className="circle-crew-top">
            <div className="circle-crew-identity">
              <div className="circle-crew-name">
                <h1><button type="button" className="circle-identity-entry app-pressable" aria-label={`Open ${circleName} group identity`} onClick={onNavigateToIdentity}>{circleName}<ChevronRight size={19} aria-hidden="true" /></button></h1>
              </div>
            </div>
            <div className="circle-crew-actions">
              <button type="button" aria-label="Switch Circle" onClick={() => showCirclePicker(true)} className="app-pressable"><ArrowLeftRight size={23} strokeWidth={1.7} /></button>
              <button type="button" aria-label="Open your profile" onClick={onNavigateToOwnProfile} className="app-pressable">
                <Avatar src={user?.avatar || ""} userId={user?.id} username={user?.username} alt={user?.displayName || user?.username || "Your profile"} size={34} disableRealtime />
              </button>
            </div>
          </div>
          {showcaseMode && <div className="circle-crew-cover">
            <img src="/images/friend-circle-previews/circle-cover.webp" alt="Friends laughing together at a rooftop dinner" fetchPriority="high" />
          </div>}
          <div className="circle-crew-members" aria-label="Circle members">
            <div className="circle-crew-figures">
              {collageMembers.map((member, index) => (
                <button type="button" key={member.id} className="circle-crew-person app-pressable" aria-label={member.isPreview ? `Preview ${member.name} — view Circle members` : `View Circle members, including ${member.name}`} onClick={onNavigateToMembers}>
                  <CircleCrewFigure name={member.name} avatar={member.avatarUrl} index={index} animate={isActive} />
                </button>
              ))}
            </div>
            <button type="button" className="circle-crew-more app-pressable" aria-label={`View all ${members.length} Circle members`} onClick={onNavigateToMembers}>
              <span><ChevronRight size={25} strokeWidth={1.6} /></span>
              <small>See More</small>
              {extraMembers > 0 && <small>+{extraMembers}</small>}
            </button>
          </div>
        </header>

        <CircleHomeSections
          openCollectionsRequest={openCollectionsRequest}
          circleId={activeCircle?.id || null}
          userId={user?.id || null}
          members={members}
          events={circleEvents}
          eventsLoading={eventsLoading}
          eventsError={eventsError}
          isActive={isActive}
          onCreateEvent={() => onNavigateToEvents?.("__create__")}
          onOpenEvent={(id) => onNavigateToEvents?.(id)}
          onOpenPost={(id) => onNavigateToPost?.(id)}
          onOpenActivity={(item) => onNavigateToActivity?.(item)}
          onOpenFriendsHighlights={() => setFriendsHighlightsOpen(true)}
          savedHighlightCount={friendsHighlights.length}
          friendsHighlights={
            <FriendsHighlightsCarousel
              highlights={friendsHighlights}
              isActive={isActive}
              onOpen={(highlight) => onNavigateToFriendsHighlight?.(highlight)}
            />
          }
        />
      </div>

      {renameOpen && canRenameCircle && activeCircle && (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 px-4 pb-[calc(var(--safe-area-bottom)+16px)] pt-10 backdrop-blur-md"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !renameBusy) setRenameOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-circle-title"
            className="w-full max-w-[480px] rounded-[28px] border border-white/10 bg-[#101311] p-5 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[#a7edce]">Circle settings</p>
                <h2 id="rename-circle-title" className="mt-1 text-[25px] font-semibold tracking-[-0.02em] text-[#e1efd7]">Rename your Circle</h2>
                <p className="mt-1.5 text-[13px] leading-5 text-[#94a3b8]">Give this space a name that feels like your people.</p>
              </div>
              <button type="button" aria-label="Close rename dialog" disabled={renameBusy} onClick={() => setRenameOpen(false)} className="app-pressable grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-[#cbd5e1]">×</button>
            </div>
            <label htmlFor="friend-circle-rename" className="sr-only">Circle name</label>
            <input
              id="friend-circle-rename"
              autoFocus
              value={renameValue}
              maxLength={80}
              onChange={(event) => setRenameValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  saveCircleName();
                }
              }}
              className="h-14 w-full rounded-2xl border border-white/12 bg-[#08090a] px-4 text-[17px] font-bold text-[#f8fafc] outline-none placeholder:text-[#64748b] focus:border-[#a7edce]"
              placeholder="e.g. Friday Night Crew"
            />
            {renameError && <p role="alert" className="mt-2 text-[13px] font-semibold text-[#fb7185]">{renameError}</p>}
            <div className="mt-4 flex gap-3">
              <button type="button" disabled={renameBusy} onClick={() => setRenameOpen(false)} className="app-pressable min-h-12 flex-1 rounded-2xl border border-white/10 bg-white/[0.05] text-[14px] font-extrabold text-[#cbd5e1]">Cancel</button>
              <button
                type="button"
                disabled={renameBusy || !renameValue.trim() || renameValue.trim() === circleName}
                onClick={saveCircleName}
                className="app-pressable min-h-12 flex-1 rounded-2xl bg-[#e1efd7] text-[14px] font-black text-[#101a14] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {renameBusy ? "Saving…" : "Save name"}
              </button>
            </div>
          </section>
        </div>
      )}
      {highlightsOpen && (
        <WeekHighlightsLibrary
          highlights={weekHighlights}
          onClose={() => setHighlightsOpen(false)}
          onOpen={(highlight) => {
            setHighlightsOpen(false);
            if (!highlight.isMock) onNavigateToHighlight?.(highlight);
          }}
        />
      )}
      {friendsHighlightsOpen && (
        <FriendsHighlightsLibrary
          highlights={friendsHighlights}
          onClose={() => setFriendsHighlightsOpen(false)}
          onOpen={(highlight) => {
            setFriendsHighlightsOpen(false);
            if (!highlight.isPreview) onNavigateToFriendsHighlight?.(highlight);
          }}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Section + tile primitives                                                 */
/* -------------------------------------------------------------------------- */

function createMockWeekHighlights(circleId: string): WeekHighlight[] {
  const addedAt = "2026-10-24T12:00:00.000Z";
  return [
    {
      id: `${circleId}:mock:prediction`, circleId, sourceId: "mock-highlight-prediction",
      kind: "prediction", statement: "Will Arjun finally confess?",
      actor: { name: "Priya", avatar: "/images/highlights/priya-rooftop.webp" },
      action: "predicts about",
      target: { name: "Arjun", avatar: "/images/highlights/arjun-rooftop.webp" }, targetType: "person",
      sourceSection: "happened", resolution: "prediction-happened", addedAt, isMock: true,
    },
    {
      id: `${circleId}:mock:promise`, circleId, sourceId: "mock-highlight-promise",
      kind: "promise", statement: "I will finally book our Goa tickets tonight.",
      actor: { name: "Dev", avatar: "/images/highlights/dev-rooftop.webp" },
      action: "promised",
      target: { name: "the crew" }, targetType: "group",
      sourceSection: "happened", resolution: "promise-kept", addedAt, isMock: true,
    },
    {
      id: `${circleId}:mock:deal`, circleId, sourceId: "mock-highlight-deal",
      kind: "deal", statement: "Late arrival means making the first toast. Deal?",
      actor: { name: "Leo", avatar: "/images/highlights/leo-rooftop.webp" },
      action: "made a deal with",
      target: { name: "Maya", avatar: "/images/highlights/maya-rooftop.webp" }, targetType: "person",
      sourceSection: "happened", resolution: "deal-lost", addedAt, isMock: true,
    },
    {
      id: `${circleId}:mock:rumour`, circleId, sourceId: "mock-highlight-rumour",
      kind: "rumour", statement: "Someone is planning a surprise rooftop party.",
      actor: { name: "Maya", avatar: "/images/highlights/maya-rooftop.webp" },
      action: "shared a rumour about",
      target: { name: "the Circle" }, targetType: "group",
      sourceSection: "happened", resolution: "rumour-confirmed", addedAt, isMock: true,
    },
    {
      id: `${circleId}:mock:custom`, circleId, sourceId: "mock-highlight-custom",
      kind: "custom", statement: "Who has the best excuse for missing brunch?",
      actor: { name: "Isha", avatar: "/images/highlights/isha-rooftop.webp" },
      action: "made a card for",
      target: { name: "the Circle" }, targetType: "group",
      sourceSection: "happened", resolution: "custom-closed", addedAt, isMock: true,
    },
    {
      id: `${circleId}:mock:truth`, circleId, sourceId: "mock-highlight-truth",
      kind: "truth", statement: "Who in the Circle knows your biggest secret?",
      actor: { name: "Isha", avatar: "/images/highlights/isha-rooftop.webp" },
      action: "asked", target: { name: "Dev", avatar: "/images/highlights/dev-rooftop.webp" }, targetType: "person",
      sourceSection: "upcoming", addedAt, isMock: true,
    },
  ];
}

function createMockFriendsHighlights(circleId: string): FriendsHighlight[] {
  return [
    {
      id: `${circleId}:friends-preview:rooftop`,
      circleId,
      isPreview: true,
      sourceKind: "circle-chat",
      sourceId: "friends-preview-rooftop",
      conversationId: circleId,
      imageUrl: "/images/friend-circle-previews/memory-rooftop-v2.webp",
      caption: "We stayed on the roof until the city went quiet.",
      author: { name: "Mira", avatar: "/images/friend-circle-previews/mira.webp" },
      addedAt: "2026-10-31T21:42:00.000Z",
    },
    {
      id: `${circleId}:friends-preview:dance-floor`,
      circleId,
      isPreview: true,
      sourceKind: "feed",
      sourceId: "friends-preview-dance-floor",
      imageUrl: "/images/friend-circle-previews/happening-game-night.webp",
      caption: "One game-night reveal. Six people losing it.",
      author: { name: "Mira", avatar: "/images/friend-circle-previews/mira.webp" },
      addedAt: "2026-10-30T19:18:00.000Z",
    },
    {
      id: `${circleId}:friends-preview:midnight-snack`,
      circleId,
      isPreview: true,
      sourceKind: "circle-chat",
      sourceId: "friends-preview-midnight-snack",
      conversationId: circleId,
      imageUrl: "/images/friend-circle-previews/memory-afterhours-v2.webp",
      caption: "The late-night chai stop nobody wanted to end.",
      author: { name: "Arjun", avatar: "/images/friend-circle-previews/arjun.webp" },
      addedAt: "2026-10-29T20:06:00.000Z",
    },
    {
      id: `${circleId}:friends-preview:after-party`,
      circleId,
      isPreview: true,
      sourceKind: "feed",
      sourceId: "friends-preview-after-party",
      imageUrl: "/images/friend-circle-previews/circle-archive.webp",
      caption: "One last group photo before the train home.",
      author: { name: "Rohan", avatar: "/images/friend-circle-previews/rohan.webp" },
      addedAt: "2026-10-28T22:34:00.000Z",
    },
  ];
}

const WEEK_HIGHLIGHT_META: Record<
  WeekHighlightKind,
  { label: string; accent: string; surface: string; icon: typeof Sparkles }
> = {
  truth: { label: "Truth", accent: "#86efac", surface: "#171d19", icon: MessageCircle },
  prediction: { label: "Prediction", accent: "#5bdcf2", surface: "#151b1f", icon: TrendingUp },
  deal: { label: "Deal", accent: "#f4e273", surface: "#151d20", icon: Handshake },
  rumour: { label: "Rumour", accent: "#ef8bb3", surface: "#20191e", icon: MessageCircle },
  promise: { label: "Promise", accent: "#c69bee", surface: "#1c1a21", icon: Sparkles },
  custom: { label: "Custom", accent: "#f1d978", surface: "#1c1c19", icon: Pencil },
};

const HIGHLIGHT_RESULT_COPY: Record<WeekHighlightResolution, [string, string]> = {
  "prediction-happened": ["Prediction was", "true"],
  "prediction-didnt": ["Prediction was", "false"],
  "deal-won": ["Deal", "completed"],
  "deal-lost": ["Deal", "fell through"],
  "deal-progress": ["Deal", "in progress"],
  "rumour-confirmed": ["Rumour was", "true"],
  "rumour-false": ["Rumour was", "false"],
  "promise-kept": ["Promise", "kept"],
  "promise-broken": ["Promise", "broken"],
  "custom-closed": ["Voting", "closed"],
};

function getHighlightResult(highlight: WeekHighlight): [string, string] {
  if (highlight.resolution) return HIGHLIGHT_RESULT_COPY[highlight.resolution];
  if (highlight.sourceSection === "happened") return ["Result", "unavailable"];
  const pending: Record<WeekHighlightKind, [string, string]> = {
    truth: ["Truth", "saved"],
    prediction: ["Prediction", "still open"],
    deal: ["Deal", "not resolved"],
    rumour: ["Rumour", "unconfirmed"],
    promise: ["Promise", "not settled"],
    custom: ["Voting", "open"],
  };
  return pending[highlight.kind];
}

function WeekHighlightCard({
  highlight,
  onOpen,
  className = "",
  style,
}: {
  highlight: WeekHighlight;
  onOpen: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  const meta = WEEK_HIGHLIGHT_META[highlight.kind];
  const Icon = meta.icon;
  const [resultLead, resultEmphasis] = getHighlightResult(highlight);
  // Emphasize the last word without changing any of the saved declaration.
  const emphasisStart = highlight.statement.search(/\S+\s*$/);
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`circle-week-highlight-card ${className}`}
      disabled={highlight.isMock}
      data-kind={highlight.kind}
      style={{
        "--highlight-accent": meta.accent,
        "--highlight-surface": meta.surface,
        ...style,
      } as CSSProperties}
      aria-label={`${highlight.isMock ? "Preview" : "Open"} ${meta.label}: ${resultLead} ${resultEmphasis}. ${highlight.statement}`}
    >
      <WeekHighlightPortraits highlight={highlight} />
      <span className="week-highlight-shade" aria-hidden="true" />
      <span className="circle-week-highlight-topline">
        <span className="circle-week-highlight-type"><Icon size={15} strokeWidth={2} /><span>{meta.label}</span></span>
        {highlight.isMock ? <span className="circle-week-highlight-sample">Preview</span> : <ArrowUpRight size={18} aria-hidden="true" />}
      </span>
      <span className="week-highlight-caption">
        <span className="week-highlight-people">{highlightPeople(highlight).map((person) => person.name).join(" & ")}</span>
        <strong className="circle-week-highlight-statement">{emphasisStart < 0 ? highlight.statement : <>{highlight.statement.slice(0, emphasisStart)}<em>{highlight.statement.slice(emphasisStart)}</em></>}</strong>
        <span className="week-highlight-context">{highlight.actor.name} {highlight.action} {highlight.target.name}</span>
        <span className="circle-week-highlight-result">{resultLead} <em>{resultEmphasis}</em></span>
      </span>
    </button>
  );
}

function WeekHighlightsGrid({
  highlights,
  onOpen,
}: {
  highlights: WeekHighlight[];
  onOpen: (highlight: WeekHighlight) => void;
}) {
  const orderedHighlights = [...highlights].sort((a, b) =>
    Number(Boolean(a.isMock)) - Number(Boolean(b.isMock)) || Date.parse(b.addedAt) - Date.parse(a.addedAt));
  if (highlights.length === 0) {
    return (
      <div className="circle-week-highlight-empty">
        <Sparkles size={22} />
        <strong>Your week starts here.</strong>
        <span>Open the three-dot menu on any text card to add a highlight.</span>
      </div>
    );
  }

  return (
    <div className="circle-week-highlight-grid" role="group" aria-label="Swipe through weekly highlights" tabIndex={0}>
      {orderedHighlights.slice(0, 5).map((highlight, index) => (
        <WeekHighlightCard
          key={highlight.id}
          highlight={highlight}
          onOpen={() => onOpen(highlight)}
          className={`circle-week-highlight-grid-card circle-week-highlight-grid-card--${index + 1}`}
        />
      ))}
    </div>
  );
}

function WeekHighlightsLibrary({
  highlights,
  onClose,
  onOpen,
}: {
  highlights: WeekHighlight[];
  onClose: () => void;
  onOpen: (highlight: WeekHighlight) => void;
}) {
  return (
    <div className="circle-week-highlight-library" role="dialog" aria-modal="true" aria-labelledby="week-highlights-title">
      <header>
        <div>
          <p className="circle-home-eyebrow">Your Circle</p>
          <h2 id="week-highlights-title">Weekly Highlights</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close Week Highlights"><X size={20} /></button>
      </header>
      <div className="circle-week-highlight-library-list">
        {highlights.map((highlight) => (
          <WeekHighlightCard key={highlight.id} highlight={highlight} onOpen={() => onOpen(highlight)} />
        ))}
      </div>
    </div>
  );
}

function FriendsHighlightMedia({ src }: { src: string }) {
  const [resolvedSrc, setResolvedSrc] = useState(src);
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    let cancelled = false;
    setResolvedSrc(src);
    setFailed(!src);
    if (!src) return;

    void signedUrlService.refreshStoredMediaUrl(src).then((freshUrl) => {
      if (cancelled || !freshUrl) return;
      setResolvedSrc(freshUrl);
      setFailed(false);
    });

    return () => {
      cancelled = true;
    };
  }, [src]);

  if (!resolvedSrc || failed) {
    return <span className="circle-friends-highlight-fallback" aria-hidden="true"><Sparkles /></span>;
  }

  return (
    <img
      src={resolvedSrc}
      alt=""
      loading="lazy"
      draggable={false}
      onError={() => setFailed(true)}
    />
  );
}

function FriendsHighlightCard({
  highlight,
  onOpen,
  className = "",
  style,
}: {
  highlight: FriendsHighlight;
  onOpen: () => void;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        if (!highlight.isPreview) onOpen();
      }}
      aria-disabled={highlight.isPreview || undefined}
      className={`circle-friends-highlight-card ${className}`}
      style={style}
      aria-label={`${highlight.isPreview ? "Preview" : "Open"} highlight from ${highlight.author.name}`}
    >
      <FriendsHighlightMedia src={highlight.imageUrl} />
      <span className="circle-friends-highlight-shade" />
      <span className="circle-friends-highlight-source">
        {highlight.sourceKind === "feed" ? "Feed post" : "Circle chat"}{highlight.isPreview ? " · Preview" : ""}
      </span>
      <span className="circle-friends-highlight-copy">
        <span className="circle-friends-highlight-author">
          <Avatar
            src={highlight.author.avatar || ""}
            userId={highlight.author.id}
            username={highlight.author.name}
            alt={highlight.author.name}
            size={36}
            disableRealtime
          />
          <strong>{highlight.author.name}</strong>
        </span>
        {highlight.caption && <strong className="circle-friends-highlight-caption">{highlight.caption}</strong>}
      </span>
    </button>
  );
}

function FriendsHighlightsCarousel({
  highlights,
  isActive,
  onOpen,
}: {
  highlights: FriendsHighlight[];
  isActive: boolean;
  onOpen: (highlight: FriendsHighlight) => void;
}) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef<number | null>(null);
  const dragging = useRef(false);
  const ignoreClick = useRef(false);
  const paused = useRef(false);
  const resumeTimer = useRef<number | null>(null);
  const activeIndex = Math.min(index, Math.max(0, highlights.length - 1));

  useEffect(() => {
    if (!isActive || highlights.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (!paused.current) setIndex((current) => (current + 1) % highlights.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [highlights.length, isActive]);

  useEffect(() => () => {
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
  }, []);

  const pauseThenResume = () => {
    paused.current = true;
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => { paused.current = false; }, 5000);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (highlights.length < 2) return;
    startX.current = event.clientX;
    dragging.current = true;
    ignoreClick.current = false;
    setIsDragging(true);
    pauseThenResume();
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || startX.current === null) return;
    let offset = event.clientX - startX.current;
    if (Math.abs(offset) > 7) ignoreClick.current = true;
    if ((activeIndex === 0 && offset > 0) || (activeIndex === highlights.length - 1 && offset < 0)) offset *= 0.35;
    setDrag(offset);
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);
    const threshold = (event.currentTarget.offsetWidth || 1) * 0.06;
    if (drag <= -threshold && activeIndex < highlights.length - 1) setIndex(activeIndex + 1);
    if (drag >= threshold && activeIndex > 0) setIndex(activeIndex - 1);
    setDrag(0);
    startX.current = null;
  };

  if (highlights.length === 0) {
    return (
      <div className="circle-friends-highlight-empty">
        <Heart size={22} />
        <strong>Save the good stuff.</strong>
        <span>Share a post, then save your favourite friend moments here.</span>
      </div>
    );
  }

  return (
    <div className="circle-friends-highlight-carousel">
      <div
        className="circle-friends-highlight-track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {highlights.map((highlight, highlightIndex) => {
          const distance = Math.abs(highlightIndex - activeIndex);
          return (
            <FriendsHighlightCard
              key={highlight.id}
              highlight={highlight}
              onOpen={() => {
                if (!ignoreClick.current) onOpen(highlight);
                ignoreClick.current = false;
              }}
              className={highlightIndex === activeIndex ? "is-active" : ""}
              style={{
                "--friends-highlight-x": `calc(${(highlightIndex - activeIndex) * 108}% + ${drag}px)`,
                "--friends-highlight-scale": Math.max(0.9, 1 - distance * 0.055),
                transition: isDragging ? "none" : undefined,
              } as CSSProperties}
            />
          );
        })}
      </div>
      {highlights.length > 1 && (
        <div className="circle-friends-highlight-pagination" aria-label="Friends Highlight pages">
          {highlights.map((highlight, highlightIndex) => (
            <button
              key={highlight.id}
              type="button"
              aria-label={`Show highlight from ${highlight.author.name}`}
              aria-current={highlightIndex === activeIndex}
              data-active={highlightIndex === activeIndex}
              onClick={() => { setIndex(highlightIndex); pauseThenResume(); }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FriendsHighlightsLibrary({
  highlights,
  onClose,
  onOpen,
}: {
  highlights: FriendsHighlight[];
  onClose: () => void;
  onOpen: (highlight: FriendsHighlight) => void;
}) {
  return (
    <div className="circle-week-highlight-library" role="dialog" aria-modal="true" aria-labelledby="friends-highlights-title">
      <header>
        <div>
          <p className="circle-home-eyebrow">Posts and chat</p>
          <h2 id="friends-highlights-title">Friends Highlights</h2>
        </div>
        <button type="button" onClick={onClose} aria-label="Close Friends Highlights"><X size={20} /></button>
      </header>
      <div className="circle-friends-highlight-library-list">
        {highlights.map((highlight) => (
          <FriendsHighlightCard key={highlight.id} highlight={highlight} onOpen={() => onOpen(highlight)} />
        ))}
      </div>
    </div>
  );
}

type EventPreview = {
  id: string;
  title: string;
  eyebrow: string;
  date: string;
  description: string;
  cover: string;
  alt: string;
  onOpen: () => void;
};

function EventPreviewCarousel({ previews, isActive }: { previews: EventPreview[]; isActive: boolean }) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const startX = useRef<number | null>(null);
  const dragging = useRef(false);
  const ignoreClick = useRef(false);
  const paused = useRef(false);
  const resumeTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!isActive || previews.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      if (!paused.current) setIndex((current) => (current + 1) % previews.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isActive, previews.length]);

  useEffect(() => () => {
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
  }, []);

  const activeIndex = Math.min(index, Math.max(0, previews.length - 1));

  const pauseThenResume = () => {
    paused.current = true;
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => { paused.current = false; }, 5000);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    startX.current = event.clientX;
    dragging.current = true;
    setIsDragging(true);
    ignoreClick.current = false;
    pauseThenResume();
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || startX.current === null) return;
    let offset = event.clientX - startX.current;
    if (Math.abs(offset) > 8) ignoreClick.current = true;
    if ((activeIndex === 0 && offset > 0) || (activeIndex === previews.length - 1 && offset < 0)) offset *= 0.35;
    setDrag(offset);
  };

  const onPointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);
    const threshold = (event.currentTarget.offsetWidth || 1) * 0.10;
    if (drag <= -threshold && activeIndex < previews.length - 1) setIndex(activeIndex + 1);
    if (drag >= threshold && activeIndex > 0) setIndex(activeIndex - 1);
    setDrag(0);
    startX.current = null;
  };

  return (
    <div className="circle-home-event-carousel">
      <div
        className="circle-home-event-track"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
      >
        {previews.map((preview, previewIndex) => (
          <button
            key={preview.id}
            type="button"
            onClick={() => {
              if (!ignoreClick.current) preview.onOpen();
              ignoreClick.current = false;
            }}
            className="circle-home-event-card"
            aria-label={`Open Event: ${preview.title}`}
            style={{
              transform: `translateX(calc(${(previewIndex - activeIndex) * 100}% + ${drag}px))`,
              transition: isDragging ? "none" : "transform 560ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <img src={preview.cover} alt={preview.alt} loading="lazy" draggable={false} />
            <span className="circle-home-event-shade" />
            <span className="circle-home-event-copy">
              <span className="circle-home-event-title">{preview.title}</span>
              <span className="circle-home-event-date">{preview.date}</span>
            </span>
            <span className="circle-home-event-open">Open event <ArrowUpRight size={18} /></span>
          </button>
        ))}
      </div>
      {previews.length > 1 && (
        <div className="circle-home-event-pagination" aria-label="Event carousel pages">
          {previews.map((preview, previewIndex) => (
            <button
              key={preview.id}
              type="button"
              aria-label={`Show ${preview.title}`}
              aria-current={previewIndex === activeIndex}
              onClick={() => { setIndex(previewIndex); pauseThenResume(); }}
              className="circle-home-event-page"
              data-active={previewIndex === activeIndex}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function SectionLabel({
  eyebrow,
  title,
  hint,
}: {
  eyebrow: string;
  title: string;
  hint?: string;
}) {
  return (
    <div className="circle-home-lower-section-label mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[10px] font-black uppercase tracking-[0.18em]">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-[21px] font-black leading-none text-white">
          {title}
        </h2>
        {hint && (
          <p className="mt-1.5 text-[11.5px] font-semibold text-[#64748b]">
            {hint}
          </p>
        )}
      </div>
      <button
        type="button"
        className="app-pressable flex shrink-0 items-center gap-1 rounded-full border border-white/8 bg-white/[0.04] px-3 py-1.5 text-[11px] font-black text-[#cbd5e1]"
      >
        See all
        <ChevronRight size={13} />
      </button>
    </div>
  );
}

function HighlightSwiper({ cards }: { cards: HighlightCard[] }) {
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState(0); // live horizontal drag offset (px)
  const startX = useRef<number | null>(null);
  const dragging = useRef(false);
  const n = cards.length;

  const SPREAD = 62; // % of card width each neighbour is shifted = peek size

  const onDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
    dragging.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || startX.current === null) return;
    let dx = e.clientX - startX.current;
    // rubber-band at the ends so it never drags into empty space
    if ((active === 0 && dx > 0) || (active === n - 1 && dx < 0)) dx *= 0.35;
    setDrag(dx);
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    const threshold = 50;
    if (drag <= -threshold && active < n - 1) setActive((i) => i + 1);
    else if (drag >= threshold && active > 0) setActive((i) => i - 1);
    setDrag(0);
    startX.current = null;
  };

  return (
    <div className="mt-5 mb-4">
      <div
        className="relative mx-auto w-[90%] max-w-[380px] touch-pan-y select-none"
        style={{ aspectRatio: "5 / 6" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {cards.map((card, i) => {
          const pos = i - active; // 0 = centre, negative = left, positive = right
          const dist = Math.abs(pos);
          const isFront = pos === 0;
          // symmetric peek: neighbours sit to the left AND right of the centre card
          const translateX = `calc(${pos * SPREAD}% + ${drag}px)`;
          const scale = Math.max(1 - dist * 0.1, 0.74);
          const translateY = dist * 14; // slight drop for depth
          const opacity = dist > 2 ? 0 : 1;
          return (
            <div
              key={card.id}
              className="absolute inset-0 overflow-hidden rounded-[30px] border border-white/8 shadow-[0_28px_70px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.06)]"
              style={{
                transform: `translate3d(${translateX}, ${translateY}px, 0) scale(${scale})`,
                opacity,
                zIndex: n - dist,
                transition: dragging.current
                  ? "none"
                  : "transform 0.45s cubic-bezier(0.22,1,0.36,1), opacity 0.45s ease",
                pointerEvents: isFront ? "auto" : "none",
              }}
            >
              {/* gradient base = fallback if photo fails */}
              <div
                className="absolute inset-0"
                style={{ background: card.gradient }}
              />
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
              {/* vignette for text legibility */}
              <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.18)_0%,transparent_30%,rgba(0,0,0,0.55)_64%,rgba(0,0,0,0.9)_100%)]" />
              <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)]" />
              {/* dim the side cards so the centre one pops */}
              <div
                className="absolute inset-0 bg-black transition-opacity duration-300"
                style={{ opacity: isFront ? 0 : 0.34 }}
              />

              {/* bottom content */}
              <div className="absolute inset-x-0 bottom-0 p-5">
                <span
                  className="text-[10px] font-black uppercase tracking-[0.16em]"
                  style={{ color: card.accent }}
                >
                  {card.kind}
                </span>
                <h3 className="mt-0.5 text-[32px] font-semibold uppercase leading-[0.92] tracking-[-0.015em] text-white drop-shadow-[0_3px_16px_rgba(0,0,0,0.8)]">
                  {card.title}
                </h3>
                <p className="mt-1.5 truncate text-[12.5px] font-semibold text-white/80">
                  {card.tagline}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[11px] font-bold text-white/60">
                  {card.meta.map((m, idx) => (
                    <span key={m} className="flex items-center gap-x-1.5">
                      {idx > 0 && <span className="text-white/30">•</span>}
                      {m}
                    </span>
                  ))}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* progress dots */}
      <div className="mt-7 flex items-center justify-center gap-1.5">
        {cards.map((c, i) => (
          <button
            key={c.id}
            type="button"
            aria-label={`Go to ${c.title}`}
            onClick={() => setActive(i)}
            className="app-pressable h-1.5 rounded-full transition-all duration-300"
            style={{
              width: i === active ? 18 : 6,
              background: i === active ? "#fff" : "rgba(255,255,255,0.28)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function MemoryCarousel({
  tiles,
  height = 300,
}: {
  tiles: Tile[];
  height?: number;
}) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState(0); // live drag offset (px)
  const startX = useRef<number | null>(null);
  const dragging = useRef(false);
  const paused = useRef(false);
  const resumeTimer = useRef<number | null>(null);
  const n = tiles.length;

  // auto-advance, pausing while the user interacts
  useEffect(() => {
    const id = window.setInterval(() => {
      if (paused.current) return;
      setIndex((i) => (i + 1) % n);
    }, 3800);
    return () => window.clearInterval(id);
  }, [n]);

  const resumeSoon = () => {
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      paused.current = false;
    }, 5000);
  };

  const onDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
    dragging.current = true;
    paused.current = true;
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || startX.current === null) return;
    let dx = e.clientX - startX.current;
    if ((index === 0 && dx > 0) || (index === n - 1 && dx < 0)) dx *= 0.4;
    setDrag(dx);
  };
  const onUp = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    dragging.current = false;
    const w = (e.currentTarget as HTMLElement).offsetWidth || 1;
    const threshold = w * 0.16;
    if (drag <= -threshold && index < n - 1) setIndex((i) => i + 1);
    else if (drag >= threshold && index > 0) setIndex((i) => i - 1);
    setDrag(0);
    startX.current = null;
    resumeSoon();
  };

  return (
    <div className="circle-panel">
      <div
        className="relative w-full touch-pan-y select-none overflow-hidden rounded-[30px] border border-white/8 shadow-[0_24px_64px_rgba(0,0,0,0.46),inset_0_1px_0_rgba(255,255,255,0.06)]"
        style={{ height }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {tiles.map((tile, i) => (
          <div
            key={tile.id}
            className="absolute inset-0"
            style={{
              transform: `translateX(calc(${(i - index) * 100}% + ${drag}px))`,
              transition: dragging.current
                ? "none"
                : "transform 0.55s cubic-bezier(0.22,1,0.36,1)",
            }}
          >
            <div
              className="absolute inset-0"
              style={{ background: tile.gradient }}
            />
            <img
              src={tile.image}
              alt={tile.title}
              loading="lazy"
              draggable={false}
              className="absolute inset-0 h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(255,255,255,0.08),transparent_42%),linear-gradient(180deg,rgba(0,0,0,0.12)_0%,transparent_34%,rgba(0,0,0,0.66)_100%)]" />
            <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.5),transparent)]" />

            <div className="absolute inset-0 flex flex-col justify-between p-4">
              <div className="flex items-center justify-between">
                <KindChip label={tile.kind} accent={tile.accent} />
                {tile.reactions != null && (
                  <span className="flex items-center gap-1 rounded-full bg-black/35 px-2.5 py-1 text-[11px] font-black text-white backdrop-blur-md">
                    <Heart size={12} className="fill-current text-[#fb7185]" />
                    {tile.reactions}
                  </span>
                )}
              </div>
              <div>
                <h3 className="text-[30px] font-semibold leading-[1.04] tracking-[0.005em] text-white drop-shadow-[0_3px_16px_rgba(0,0,0,0.7)]">
                  {tile.title}
                </h3>
                {tile.subtitle && (
                  <p className="mt-1.5 max-w-[88%] text-[13.5px] font-semibold leading-snug text-white/80">
                    {tile.subtitle}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* progress dots */}
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {tiles.map((t, i) => (
          <button
            key={t.id}
            type="button"
            aria-label={`Go to ${t.title}`}
            onClick={() => {
              setIndex(i);
              paused.current = true;
              resumeSoon();
            }}
            className="app-pressable h-1.5 rounded-full transition-all duration-300"
            style={{
              width: i === index ? 18 : 6,
              background: i === index ? "#fff" : "rgba(255,255,255,0.26)",
            }}
          />
        ))}
      </div>
    </div>
  );
}

function SmallTile({ tile, caption }: { tile: Tile; caption: string }) {
  return (
    <div className="circle-panel">
      <p className="mb-2 text-[11px] font-black uppercase tracking-[0.12em] text-[#94a3b8]">
        {caption}
      </p>
      <button
        type="button"
        className="app-pressable relative block aspect-[4/5] w-full overflow-hidden rounded-[26px] border border-white/8 text-left shadow-[0_18px_48px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.06)]"
      >
        <div
          className="absolute inset-0"
          style={{ background: tile.gradient }}
        />
        <img
          src={tile.image}
          alt={tile.title}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.1)_0%,transparent_40%,rgba(0,0,0,0.7)_100%)]" />
        <div className="absolute left-3 top-3">
          <KindChip label={tile.kind} accent={tile.accent} />
        </div>
        <div className="absolute inset-x-3 bottom-3">
          <h3 className="text-[16px] font-extrabold leading-[1.08] tracking-[0.005em] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)]">
            {tile.title}
          </h3>
          {tile.subtitle && (
            <p className="mt-1 line-clamp-2 text-[11.5px] font-semibold leading-snug text-white/72">
              {tile.subtitle}
            </p>
          )}
        </div>
      </button>
    </div>
  );
}

function Carousel({ tiles }: { tiles: Tile[] }) {
  return (
    <div className="circle-hide-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 pt-1">
      {tiles.map((tile) => (
        <button
          key={tile.id}
          type="button"
          className="app-pressable relative block aspect-[3/4] w-[150px] shrink-0 snap-start overflow-hidden rounded-[24px] border border-white/8 text-left shadow-[0_16px_42px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          <div
            className="absolute inset-0"
            style={{ background: tile.gradient }}
          />
          <img
            src={tile.image}
            alt={tile.title}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.1)_0%,transparent_42%,rgba(0,0,0,0.66)_100%)]" />
          <div className="absolute left-2.5 top-2.5">
            <KindChip label={tile.kind} accent={tile.accent} />
          </div>
          <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-1">
            <h3 className="text-[13.5px] font-extrabold leading-[1.1] tracking-[0.005em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]">
              {tile.title}
            </h3>
            <ArrowUpRight size={15} className="shrink-0 text-white/70" />
          </div>
        </button>
      ))}
      <div className="w-1 shrink-0" aria-hidden="true" />
    </div>
  );
}
