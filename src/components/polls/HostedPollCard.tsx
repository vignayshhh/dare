"use client";

import { useEffect, useState } from "react";
import type { PollChoice, PollSummary } from "@/types/poll";
import { withCircleHeader } from "@/lib/circleContext";

type Props = { pollId: string; compact?: boolean; onPollChange?: (poll: PollSummary) => void };

async function requestPoll(pollId: string, body?: { choice?: PollChoice; undo?: true }) {
  const response = await withCircleHeader(fetch)(`/api/polls/${encodeURIComponent(pollId)}`, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.poll) throw new Error(payload.error || "Poll unavailable");
  return payload.poll as PollSummary;
}

/** The only client presentation for hosted polls. Raw verdict rows never reach it. */
export function HostedPollCard({ pollId, compact = false, onPollChange }: Props) {
  const [poll, setPoll] = useState<PollSummary | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => {
    let alive = true;
    void requestPoll(pollId).then(value => { if (alive) { setPoll(value); onPollChange?.(value); } }).catch(() => {
      if (alive) setError("Poll unavailable");
    });
    return () => { alive = false; };
  }, [pollId, onPollChange]);

  const choose = async (choice: PollChoice) => {
    if (!poll || pending || !poll.canVote) return;
    setPending(true); setError("");
    try {
      const next = await requestPoll(pollId, { choice });
      setPoll(next); onPollChange?.(next);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save vote"); }
    finally { setPending(false); }
  };
  if (error && !poll) return null;
  if (!poll) return <div className="hosted-poll-card" aria-busy="true">Loading poll…</div>;
  const total = poll.results?.total || 0;
  const closed = Boolean(poll.closedAt) || !poll.canVote;
  return <section className={`hosted-poll-card ${compact ? "is-compact" : ""}`} onClick={event => event.stopPropagation()} onPointerDown={event => event.stopPropagation()}>
    <small>{closed ? "FINAL POLL" : "POLL"}</small><strong>{poll.question}</strong>
    <div className="hosted-poll-options">
      {poll.options.map(option => {
        const votes = poll.results?.[option.id] || 0;
        const percent = total ? Math.round(votes * 100 / total) : 0;
        return <button key={option.id} type="button" disabled={pending || closed} className={poll.myVote === option.id ? "is-selected" : ""} onClick={() => void choose(option.id)}>
          {poll.canSeeResults && <i style={{ width: `${percent}%` }} />}
          <span>{option.label}</span>{poll.canSeeResults && <em>{percent}%</em>}
        </button>;
      })}
    </div>
    <footer>{error || (closed ? `${total} vote${total === 1 ? "" : "s"} · final` : poll.canSeeResults ? `${total} vote${total === 1 ? "" : "s"}` : "Vote to reveal what the Circle thinks")}</footer>
  </section>;
}
