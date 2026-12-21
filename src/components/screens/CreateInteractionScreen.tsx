"use client";

import { getChatSource } from "@/lib/chatContext";
import { ChatSourceQuote } from "../circles/CircleChatScreen";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Search, X, Check } from "lucide-react";
import { dareService, truthService } from "@/middleware/services/service-factory";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useUserSearchStore } from "@/stores/useUserSearchStore";
import { type UserProfile } from "@/middleware/services/user.service";
import { friendsService } from "@/middleware/services/friends.service";
import { Avatar } from "@/components/ui/Avatar";
import { OptionalCardPhoto, uploadCardPhoto } from "@/components/ui/OptionalCardPhoto";
import { DareSentCinematicScreen } from "./DareSentCinematicScreen";
import "./create-dare-cinematic.css";

interface Friend { id: string; name: string; username: string; avatar: string; }
interface CreateInteractionScreenProps { mode: "truth" | "dare"; onBack: () => void; initialRecipient?: Friend | null; }
const TRUTH_PROMPTS = ["What’s the funniest thing you’ve hidden from the group?", "Which song do you secretly know every word to?", "Who in this room gives the best advice?"];
const DARE_PROMPTS = ["Let the group choose your next profile pic.", "Do a dramatic movie scene together.", "Make chai for everyone."];
const asFriend = (profile: UserProfile): Friend => ({ id: profile.user_id || profile.id, name: profile.display_name || profile.username, username: profile.username, avatar: profile.avatar_url || "" });

export function CreateInteractionScreen({ mode, onBack, initialRecipient }: CreateInteractionScreenProps) {
  const [selectedFriends, setSelectedFriends] = useState<Friend[]>(initialRecipient ? [initialRecipient] : []);
  const [content, setContent] = useState(() => getChatSource()?.body.slice(0, 500) || "");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [suggestedFriends, setSuggestedFriends] = useState<Friend[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(true);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [submitError, setSubmitError] = useState("");
  const [showDareSentCinematic, setShowDareSentCinematic] = useState(false);
  const [truthDuration, setTruthDuration] = useState<"86400" | "604800" | "2592000">("604800");
  const submitLock = useRef(false);
  const { user } = useAuthStore();
  const { searchUsers, searchResults, isSearching } = useUserSearchStore();
  const isTruth = mode === "truth";
  const isSubmitting = submitStatus === "sending" || submitStatus === "sent";
  const searchTerm = tagInput.replace(/^@/, "").trim();

  useEffect(() => {
    if (!showDareSentCinematic) return;
    const timer = window.setTimeout(onBack, 2800);
    return () => window.clearTimeout(timer);
  }, [onBack, showDareSentCinematic]);

  useEffect(() => {
    if (initialRecipient) setSelectedFriends((previous) => previous.some((friend) => friend.id === initialRecipient.id) ? previous : [initialRecipient, ...previous]);
  }, [initialRecipient]);

  useEffect(() => {
    let active = true;
    if (!user?.id) { setSuggestedFriends([]); setLoadingFriends(false); return; }
    setLoadingFriends(true);
    friendsService.getFriends(user.id).then((profiles) => {
      if (active) setSuggestedFriends(profiles.filter((profile) => profile.user_id !== user?.id).slice(0, 15).map(asFriend));
    }).catch(() => { if (active) setSuggestedFriends([]); })
      .finally(() => { if (active) setLoadingFriends(false); });
    return () => { active = false; };
  }, [user?.id]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (searchTerm) void searchUsers(searchTerm);
      else useUserSearchStore.getState().clearSearch();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [searchTerm, searchUsers]);

  const toggleFriend = (friend: Friend) => setSelectedFriends((previous) => previous.some((item) => item.id === friend.id) ? previous.filter((item) => item.id !== friend.id) : [...previous, friend]);
  const handleSubmit = async () => {
    if (submitLock.current || !user?.id || !selectedFriends.length || !content.trim()) return;
    submitLock.current = true;
    setSubmitStatus("sending");
    setSubmitError("");
    const sent: string[] = [];
    try {
      const photoUrl = isTruth ? await uploadCardPhoto(photoFile, user.id) : undefined;
      for (const friend of selectedFriends) {
        const result = isTruth
          ? await truthService.createTruth({ challengerId: user.id, receiverId: friend.id, question: content.trim(), votingDurationSeconds: Number(truthDuration), photoUrl })
          : await dareService.createDare({ challengerId: user.id, receiverId: friend.id, description: content.trim() });
        if (!result.success) throw new Error(result.error || "Couldn’t send it. Please try again.");
        sent.push(friend.id);
      }
      setSubmitStatus("sent");
      if (isTruth) onBack();
      else setShowDareSentCinematic(true);
    } catch (error) {
      setSelectedFriends((previous) => previous.filter((friend) => !sent.includes(friend.id)));
      setSubmitError(error instanceof Error ? error.message : "Couldn’t send it. Please try again.");
      setSubmitStatus("error");
    } finally { submitLock.current = false; }
  };

  if (showDareSentCinematic && !isTruth) return <DareSentCinematicScreen recipientLabel={selectedFriends[0]?.username} />;
  const displayedFriends = (searchTerm ? searchResults.map(asFriend) : suggestedFriends).filter((friend) => friend.id !== user?.id);
  return (
    <div className={`screen-container create-interaction-screen create-dare-screen dare-cinematic dare-cinematic--${mode}`}>
      <header className="dare-cinematic__nav">
        <button type="button" onClick={onBack} className="dare-cinematic__back" aria-label="Go back"><ArrowLeft size={21} /></button>
        <span>{isTruth ? "Create truth" : "Create dare"}</span><span className="dare-cinematic__nav-spacer" aria-hidden="true" />
      </header>
      <main className="dare-cinematic__main">
        {getChatSource() && <ChatSourceQuote source={getChatSource()!} />}
        <div className="dare-cinematic__intro">
          <p className="dare-cinematic__eyebrow">{isTruth ? "TRUTH" : "DARE"}</p>
          <h1>{isTruth ? "Ask what they’re really thinking." : "Give your friend a daring challenge to do."}</h1>
          <p className="dare-cinematic__subtitle">{isTruth ? "Go deeper. Real answers, stronger connections." : "Keep it playful. Keep it close."}</p>
        </div>
        <fieldset className="dare-cinematic__fields" disabled={isSubmitting}>
          <section className="dare-cinematic__section" aria-labelledby="interaction-recipient-label">
            <h2 id="interaction-recipient-label">{isTruth ? "Who’s answering?" : "Who’s taking the dare?"}</h2>
            <div className="dare-cinematic__search">
              <Search size={19} aria-hidden="true" /><input aria-label="Search friends by username" placeholder="Find a friend" value={tagInput} onChange={(event) => setTagInput(event.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} />
              {tagInput && <button type="button" onClick={() => setTagInput("")} aria-label="Clear search"><X size={17} /></button>}
            </div>
            <div className="dare-cinematic__people" aria-label="Suggested friends">
              {(searchTerm ? isSearching : loadingFriends) ? <p role="status" className="dare-cinematic__status">Finding friends…</p>
                : displayedFriends.length ? displayedFriends.map((friend) => <button key={friend.id} type="button" className="dare-cinematic__person" aria-pressed={selectedFriends.some((item) => item.id === friend.id)} onClick={() => toggleFriend(friend)}>
                  <span className="dare-cinematic__portrait"><Avatar src={friend.avatar} alt={friend.name} size="md" userId={friend.id} username={friend.username} />{selectedFriends.some((item) => item.id === friend.id) && <span className="dare-cinematic__check"><Check size={11} /></span>}</span><span>{friend.name}</span>
                </button>) : <p className="dare-cinematic__status">{searchTerm ? "No friends found. Try another name." : "Search for a friend by username."}</p>}
            </div>
            {selectedFriends.length > 0 && <div className="dare-cinematic__selected">{selectedFriends.map((friend) => <button type="button" key={friend.id} onClick={() => toggleFriend(friend)} aria-label={`Remove ${friend.name}`}><Avatar src={friend.avatar} alt={friend.name} size="xs" userId={friend.id} username={friend.username} /><span>{friend.name}</span><X size={14} /></button>)}</div>}
          </section>
          <section className="dare-cinematic__section">
            <label htmlFor="interaction-content">{isTruth ? "Your question" : "The dare"}</label>
            <textarea id="interaction-content" value={content} onChange={(event) => setContent(event.target.value)} placeholder={isTruth ? "What have you always wanted to ask?" : "What’s the challenge?"} rows={4} />
            {isTruth ? <OptionalCardPhoto file={photoFile} onChange={setPhotoFile} accent="#86efac" disabled={isSubmitting} /> : null}
          </section>
          {isTruth ? <section className="dare-cinematic__section" aria-labelledby="truth-window-label">
            <h2 id="truth-window-label">Voting window after they answer</h2>
            <p className="dare-cinematic__status">You can close the answer early after it posts. It can’t be extended or reopened.</p>
            <div className="dare-cinematic__people" role="group" aria-label="Truth voting window">
              {([['86400', '1 day'], ['604800', '7 days'], ['2592000', '30 days']] as const).map(([value, label]) => <button key={value} type="button" className="dare-cinematic__person" aria-pressed={truthDuration === value} onClick={() => setTruthDuration(value)}><span>{label}</span>{truthDuration === value ? <Check size={15} aria-hidden="true" /> : null}</button>)}
            </div>
          </section> : null}
          <section className="dare-cinematic__section dare-cinematic__prompts" aria-labelledby="interaction-prompt-label">
            <h2 id="interaction-prompt-label">Need a spark?</h2>
            {(isTruth ? TRUTH_PROMPTS : DARE_PROMPTS).map((prompt) => <button type="button" key={prompt} onClick={() => setContent(prompt)}><span>{prompt}</span><ArrowUpRight size={17} aria-hidden="true" /></button>)}
          </section>
        </fieldset>
        {submitError && <p className="dare-cinematic__error" role="alert">{submitError}</p>}
        <footer className="dare-cinematic__footer"><button type="button" className="dare-cinematic__submit" onClick={handleSubmit} disabled={!user?.id || !selectedFriends.length || !content.trim() || isSubmitting} aria-busy={submitStatus === "sending"}>{isSubmitting ? "Sending…" : isTruth ? "Ask the question" : "Send dare"}<ArrowUpRight size={19} aria-hidden="true" /></button></footer>
      </main>
    </div>
  );
}
