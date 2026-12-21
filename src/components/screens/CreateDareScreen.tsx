"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, Search, X } from "lucide-react";
import { useDareStore } from "../../stores/useDareStore";
import { useAuthStore } from "../../stores/useAuthStore-v2";
import { useUserSearchStore } from "../../stores/useUserSearchStore";
import { Avatar } from "../ui/Avatar";
import { DareSentCinematicScreen } from "./DareSentCinematicScreen";
import { type UserProfile } from "../../middleware/services/user.service";
import { friendsService } from "@/middleware/services/friends.service";
import "./create-dare-cinematic.css";

interface CreateDareScreenProps { onBack: () => void; }
const prompts = [
  "Let the group choose your next profile pic.",
  "Do a dramatic movie scene together.",
  "Make chai for everyone.",
];

export function CreateDareScreen({ onBack }: CreateDareScreenProps) {
  const [selectedFriends, setSelectedFriends] = useState<string[]>([]);
  const [selectedProfiles, setSelectedProfiles] = useState<Record<string, UserProfile>>({});
  const [dareDescription, setDareDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showDareSentCinematic, setShowDareSentCinematic] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const { createDare, creatingDare } = useDareStore();
  const { user } = useAuthStore();
  const { searchUsers, searchResults, isSearching } = useUserSearchStore();

  useEffect(() => {
    if (!showDareSentCinematic) return;
    const timer = window.setTimeout(onBack, 2800);
    return () => window.clearTimeout(timer);
  }, [onBack, showDareSentCinematic]);

  useEffect(() => {
    let active = true;
    if (!user?.id) { setAvailableUsers([]); setIsLoadingUsers(false); return; }
    setIsLoadingUsers(true);
    friendsService.getFriends(user.id).then((profiles) => {
      if (active) setAvailableUsers(profiles.filter((profile) => profile.user_id !== user?.id).slice(0, 15));
    }).catch(() => { if (active) setAvailableUsers([]); })
      .finally(() => { if (active) setIsLoadingUsers(false); });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim()) void searchUsers(searchQuery.trim());
      else useUserSearchStore.getState().clearSearch();
    }, 150);
    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers]);

  const toggleFriend = (profile: UserProfile) => {
    setSelectedProfiles((previous) => ({ ...previous, [profile.user_id]: profile }));
    setSelectedFriends((previous) => previous.includes(profile.user_id)
      ? previous.filter((id) => id !== profile.user_id) : [...previous, profile.user_id]);
  };

  const handleCreateDare = async () => {
    if (!user || !selectedFriends.length || !dareDescription.trim() || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError("");
    const sent: string[] = [];
    try {
      for (const friendId of selectedFriends) {
        const created = await createDare({ challenger_id: user.id, receiver_id: friendId, description: dareDescription.trim() });
        if (!created) throw new Error(useDareStore.getState().error || "Couldn't send this dare. Please try again.");
        sent.push(friendId);
      }
      setShowDareSentCinematic(true);
    } catch (error) {
      // Keep only unsent recipients selected, so retrying does not resend successful dares.
      setSelectedFriends((previous) => previous.filter((id) => !sent.includes(id)));
      setSubmitError(error instanceof Error ? error.message : "Couldn't send this dare. Please try again.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (showDareSentCinematic) {
    return <DareSentCinematicScreen recipientLabel={selectedProfiles[selectedFriends[0]]?.username} />;
  }

  const busy = isSubmitting || creatingDare;
  const displayedUsers = (searchQuery.trim() ? searchResults : availableUsers).filter((profile) => profile.user_id !== user?.id);
  return (
    <div className="screen-container create-dare-screen dare-cinematic dare-cinematic--dare">
      <header className="dare-cinematic__nav">
        <button type="button" onClick={onBack} aria-label="Go back" className="dare-cinematic__back"><ArrowLeft size={21} /></button>
        <span>Create dare</span>
        <span className="dare-cinematic__nav-spacer" aria-hidden="true" />
      </header>
      <main className="dare-cinematic__main">
        <div className="dare-cinematic__intro">
          <p className="dare-cinematic__eyebrow">DARE</p>
          <h1>Give your friend a daring challenge to do.</h1>
          <p className="dare-cinematic__subtitle">Keep it playful. Keep it close.</p>
        </div>
        <fieldset disabled={busy} className="dare-cinematic__fields">
          <section aria-labelledby="dare-recipients-label" className="dare-cinematic__section">
            <h2 id="dare-recipients-label">Who’s taking the dare?</h2>
            <div className="dare-cinematic__search">
              <Search size={19} aria-hidden="true" />
              <input aria-label="Search friends" placeholder="Find a friend" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} />
              {searchQuery && <button type="button" aria-label="Clear search" onClick={() => setSearchQuery("")}><X size={17} /></button>}
            </div>
            <div className="dare-cinematic__people" aria-label="Suggested friends">
              {(searchQuery.trim() ? isSearching : isLoadingUsers) ? <p className="dare-cinematic__status" role="status">Finding friends…</p>
                : displayedUsers.length ? displayedUsers.map((profile) => (
                  <button type="button" className="dare-cinematic__person" key={profile.user_id} onClick={() => toggleFriend(profile)} aria-pressed={selectedFriends.includes(profile.user_id)}>
                    <span className="dare-cinematic__portrait"><Avatar src={profile.avatar_url || ""} alt={profile.display_name || profile.username} size="md" userId={profile.user_id} username={profile.username} />{selectedFriends.includes(profile.user_id) && <span className="dare-cinematic__check"><Check size={11} /></span>}</span>
                    <span>{profile.display_name || profile.username}</span>
                  </button>
                )) : <p className="dare-cinematic__status">{searchQuery ? "No friends found. Try another name." : "Search for someone to send your dare to."}</p>}
            </div>
            {selectedFriends.length > 0 && <div className="dare-cinematic__selected">
              {selectedFriends.map((id) => <button key={id} type="button" onClick={() => setSelectedFriends((previous) => previous.filter((value) => value !== id))} aria-label={`Remove ${selectedProfiles[id]?.display_name || selectedProfiles[id]?.username || "friend"}`}><span>{selectedProfiles[id]?.display_name || selectedProfiles[id]?.username || "Friend"}</span><X size={14} /></button>)}
            </div>}
          </section>
          <section className="dare-cinematic__section">
            <label htmlFor="cinematic-dare-description">The dare</label>
            <textarea id="cinematic-dare-description" value={dareDescription} onChange={(event) => setDareDescription(event.target.value)} placeholder="What’s the challenge?" rows={4} />
          </section>
          <section aria-labelledby="dare-prompts-label" className="dare-cinematic__section dare-cinematic__prompts">
            <h2 id="dare-prompts-label">Need a spark?</h2>
            {prompts.map((prompt) => <button type="button" key={prompt} onClick={() => setDareDescription(prompt)}><span>{prompt}</span><ArrowUpRight size={17} aria-hidden="true" /></button>)}
          </section>
        </fieldset>
        {submitError && <p className="dare-cinematic__error" role="alert">{submitError}</p>}
        <footer className="dare-cinematic__footer">
          <button className="dare-cinematic__submit" type="button" onClick={handleCreateDare} disabled={!user || !selectedFriends.length || !dareDescription.trim() || busy} aria-busy={busy}>{busy ? "Sending…" : "Send dare"}<ArrowUpRight size={19} aria-hidden="true" /></button>
        </footer>
      </main>
    </div>
  );
}
