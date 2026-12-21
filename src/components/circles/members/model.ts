export const awardCategories = ["Funniest member", "Best storyteller", "Most adventurous", "Biggest foodie", "Thoughtful friend", "Creative spark"] as const;
export const relationshipLabels = ["Partners in Crime", "Travel Buddies", "Best Friends", "Go-to People", "Study Partners", "Favourite Debate Opponents"] as const;
export type MemberKind = "profile" | "take" | "relationship" | "award" | "question" | "highlight" | "milestone";
export type MemberData = {
  bio?: string; interests?: string; personality?: string; obsession?: string; favourites?: string;
  bucketList?: string; fact?: string; awardsOptIn?: boolean; takesVisible?: boolean;
  options?: string[]; date?: string; occasion?: string;
  mediaPath?: string; mediaType?: "image" | "video"; mediaUrl?: string;
};
export type MemberEntry = {
  id: string; kind: MemberKind; author_id: string; subject_id: string; title: string; body: string;
  data: MemberData; status: "active" | "pending" | "confirmed"; created_at: string; round: string | null;
};
export type MemberVote = { entry_id: string; user_id: string };
export type MemberAttempt = { question_id: string; user_id: string; choice: number | null; correct: boolean };
export type MemberReport = { entry_id: string; reporter_id: string; reason: string };
export type MembersSnapshot = {
  entries: MemberEntry[]; votes: MemberVote[]; reactions: MemberVote[]; attempts: MemberAttempt[];
  joined: { user_id: string; joined_at: string }[]; reports: MemberReport[]; round: string;
};
export type MemberDraft = {
  id?: string; kind: MemberKind; subjectId: string; title: string; body?: string; data?: MemberData; answer?: number;
};
export const emptyMembers: MembersSnapshot = { entries: [], votes: [], reactions: [], attempts: [], joined: [], reports: [], round: "" };
export function profileFor(entries: MemberEntry[], id: string) {
  return entries.find(e => e.kind === "profile" && e.subject_id === id);
}
export function relationshipsFor(entries: MemberEntry[], id: string) {
  return entries.filter(e => e.kind === "relationship" && (e.author_id === id || e.subject_id === id));
}
// Ties are celebrated together. These results belong to one occasion, never a lifetime leaderboard.
export function awardWinners(entries: MemberEntry[], votes: MemberVote[], round?: string) {
  const awards = entries.filter(e => e.kind === "award" && (!round || e.round === round));
  return awards.filter(e => {
    const count = votes.filter(v => v.entry_id === e.id).length;
    return count > 0 && !awards.some(other => other.round === e.round && other.title === e.title && votes.filter(v => v.entry_id === other.id).length > count);
  });
}
