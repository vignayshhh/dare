/**
 * Viewer-safe contract for Polls hosted by Stories or Circle chat.
 *
 * The database still uses the legacy verdict tables as the canonical vote
 * store.  The client must use this shape instead of reading raw verdict rows:
 * raw totals are deliberately absent when an open poll has not been voted on.
 */
export type PollChoice = "one" | "two";
export type PollHostKind = "story" | "chat";

export interface PollOption {
  id: PollChoice;
  label: string;
}

export interface PollResultTotals {
  one: number;
  two: number;
  total: number;
}

export interface PollSummary {
  id: string;
  hostKind: PollHostKind;
  hostId: string;
  question: string;
  options: [PollOption, PollOption];
  mediaUrl: string | null;
  closesAt: string;
  closedAt: string | null;
  myVote: PollChoice | null;
  canVote: boolean;
  canSeeResults: boolean;
  /** Null is intentional for unvoted, non-owner viewers while the poll is open. */
  results: PollResultTotals | null;
  revision: number;
}

export interface CreatePollInput {
  question: string;
  choiceOne: string;
  choiceTwo: string;
  /** A stable retry key generated once when the composer opens. */
  idempotencyKey: string;
  closesAt?: string;
}
