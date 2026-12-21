"use client";

import { getChatSource } from "@/lib/chatContext";
import { ChatSourceQuote } from "../circles/CircleChatScreen";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  ChevronRight,
  Gift,
  Laugh,
  Loader2,
  Sparkles,
  Trophy,
  UserRound,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import {
  type Friend,
  friendsService,
} from "@/middleware/services/friends.service";
import { type PredictionSubject } from "@/stores/usePredictionStore";
import { type DealScope, useDealStore } from "@/stores/useDealStore";
import { Avatar } from "../ui/Avatar";
import { OptionalCardPhoto, uploadCardPhoto } from "../ui/OptionalCardPhoto";
import "./create-deal-cinematic.css";

function getFriendId(friend: Friend) {
  return friend.user_id || friend.id || "";
}

function getFriendName(friend: Friend) {
  return friend.display_name || friend.username || "Friend";
}

function getFriendAvatar(friend: Friend) {
  return friend.avatar_url || "";
}

function defaultResolutionValue() {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  date.setHours(21, 0, 0, 0);
  const offsetMs = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

function safeResolutionIso(value: string) {
  const parsed = new Date(value);
  if (!Number.isNaN(parsed.getTime()) && parsed.getTime() > Date.now()) {
    return parsed.toISOString();
  }
  return new Date(Date.now() + 60 * 60 * 1000).toISOString();
}

export function CreateDealScreen({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated?: () => void;
}) {
  const { user } = useAuthStore();
  const createDeal = useDealStore((state) => state.createDeal);
  const [scope, setScope] = useState<DealScope>("self");
  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [event, setEvent] = useState(() => getChatSource()?.body.slice(0, 280) || "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [winOutcome, setWinOutcome] = useState("");
  const [loseOutcome, setLoseOutcome] = useState("");
  const [resolutionDate, setResolutionDate] = useState(defaultResolutionValue);
  const [status, setStatus] = useState<"idle" | "sending" | "posted">("idle");

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    setLoadingFriends(true);
    friendsService
      .getFriends(user.id)
      .then((items) => {
        if (!cancelled) setFriends(items);
      })
      .catch(() => {
        if (!cancelled) setFriends([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingFriends(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const selectedFriend = useMemo(
    () => friends.find((friend) => getFriendId(friend) === selectedFriendId),
    [friends, selectedFriendId],
  );

  const subject = useMemo<PredictionSubject | null>(() => {
    if (scope === "self") return { type: "event", name: "myself" };
    if (scope === "group") return { type: "group", name: "The group" };
    if (scope === "crew") return { type: "group", name: "The crew" };
    if (!selectedFriend) return null;
    return {
      type: "friend",
      id: getFriendId(selectedFriend),
      name: getFriendName(selectedFriend),
      username: selectedFriend.username,
      avatar: getFriendAvatar(selectedFriend),
    };
  }, [scope, selectedFriend]);

  const [submitError, setSubmitError] = useState("");
  const canPost =
    status === "idle" &&
    Boolean(user?.id) &&
    Boolean(subject) &&
    event.trim().length > 0 &&
    winOutcome.trim().length > 0 &&
    loseOutcome.trim().length > 0 &&
    resolutionDate.trim().length > 0;

  const handleSubmit = async () => {
    if (!user?.id || !subject || !canPost) return;
    setStatus("sending");
    setSubmitError("");
    try {
    const photoUrl = await uploadCardPhoto(photoFile, user.id);
    await createDeal({
      photoUrl,
      scope,
      subject,
      event,
      winOutcome,
      loseOutcome,
      resolutionDate: safeResolutionIso(resolutionDate),
      creator: {
        id: user.id,
        name: user.displayName || user.username || "You",
        username: user.username,
        avatar: user.avatar || "",
      },
    });
    setStatus("posted");
    window.setTimeout(() => {
      onCreated?.();
    }, 520);
    } catch (error) {
      setStatus("idle");
      setSubmitError(error instanceof Error ? error.message : "Could not save. Try again.");
    }
  };

  return (
    <div className="deal-create-screen">
      <div className="deal-create-shell">
        <nav className="deal-create-nav" aria-label="Create deal">
          <button type="button" onClick={onBack} className="deal-back" aria-label="Back"><ArrowLeft size={22} /></button>
        </nav>
        <main className="deal-create-content">
          <div className="deal-create-heading">
            <p>Deal</p><h1>Shake on it</h1>
            <span>Make a deal, set a date, and hold each other to it.</span>
          </div>
          {getChatSource() && <ChatSourceQuote source={getChatSource()!} />}
          <section className="deal-create-section" aria-labelledby="deal-audience-label">
            <h2 id="deal-audience-label" className="deal-label">Who's this deal with?</h2>
            <div className="deal-audiences">
              {([
                ["self", UserRound, "Myself"],
                ["friend", Gift, "A friend"],
                ["group", Users, "Group"],
                ["crew", Sparkles, "Crew"],
              ] as const).map(([itemScope, Icon, label]) => (
                <button key={itemScope} type="button" onClick={() => setScope(itemScope)} aria-pressed={scope === itemScope} className="deal-audience">
                  <Icon size={18} />{label}
                </button>
              ))}
            </div>
            {scope === "friend" && (
              <div className="deal-friends" aria-label="Choose a friend">
                {loadingFriends ? <p className="deal-empty" role="status">Loading friends?</p> : friends.length > 0 ? friends.map((friend) => {
                  const friendId = getFriendId(friend);
                  const selected = friendId === selectedFriendId;
                  return (
                    <button key={friendId} type="button" onClick={() => setSelectedFriendId(friendId)} aria-pressed={selected} className="deal-friend">
                      <Avatar src={getFriendAvatar(friend)} alt={getFriendName(friend)} size={38} fallbackText={getFriendName(friend).charAt(0)} userId={friendId} username={friend.username} disableRealtime />
                      <span className="deal-friend-name"><strong>{getFriendName(friend)}</strong><span>@{friend.username || "friend"}</span></span>
                      {selected ? <Check size={18} /> : <ChevronRight size={17} />}
                    </button>
                  );
                }) : <p className="deal-empty">No friends loaded yet.</p>}
              </div>
            )}
          </section>
          <section className="deal-create-section">
            <label htmlFor="deal-event" className="deal-label">The deal</label>
            <div className="deal-text-surface">
              <textarea id="deal-event" value={event} onChange={(e) => setEvent(e.target.value)} placeholder="If I pass this exam?" maxLength={160} required />
              <span className="deal-character-count">{event.length}/160</span>
            </div>
            <OptionalCardPhoto file={photoFile} onChange={setPhotoFile} accent="#7dd3fc" disabled={status !== "idle"} />
          </section>
          <section className="deal-create-section">
            <label htmlFor="deal-win" className="deal-label"><Trophy size={15} />If I win</label>
            <input id="deal-win" className="deal-input" value={winOutcome} onChange={(e) => setWinOutcome(e.target.value)} placeholder="Pizza for everyone" maxLength={120} required />
          </section>
          <section className="deal-create-section">
            <label htmlFor="deal-lose" className="deal-label"><Laugh size={15} />If I lose</label>
            <input id="deal-lose" className="deal-input" value={loseOutcome} onChange={(e) => setLoseOutcome(e.target.value)} placeholder="Post my old school photos" maxLength={120} required />
          </section>
          <section className="deal-create-section">
            <label htmlFor="deal-resolution" className="deal-label">Resolution date</label>
            <div className="deal-date-surface">
              <CalendarClock size={21} aria-hidden="true" />
              <input id="deal-resolution" type="datetime-local" value={resolutionDate} onChange={(e) => setResolutionDate(e.target.value)} required />
            </div>
          </section>
          {submitError && <p role="alert" className="deal-submit-error">{submitError}</p>}
        </main>
        <footer className="deal-create-footer">
          <button type="button" disabled={!canPost} onClick={handleSubmit} className="deal-submit" aria-busy={status === "sending"}>
            {status === "posted" ? <Check size={19} /> : status === "sending" ? <Loader2 size={18} className="deal-spinner" /> : null}
            {status === "posted" ? "Deal made" : status === "sending" ? "Making the deal?" : "Make the deal"}
          </button>
        </footer>
      </div>
    </div>
  );
}
