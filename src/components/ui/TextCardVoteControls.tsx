"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import "./text-card-vote-controls.css";

type VoteOption = {
  value: string;
  label: string;
  selectedLabel?: string;
  baseClass: string;
  selectedClass: string;
};

const HOLD_TO_UNDO_MS = 700;
const TAP_MAX_MS = 250;
const HOLD_MOVE_TOLERANCE = 10;

export function TextCardVoteControls({
  options,
  selectedVote,
  onCommit,
  onUndo,
  onShowVoters,
}: {
  options: VoteOption[];
  selectedVote?: string;
  onCommit: (value: string) => void;
  onUndo?: () => void;
  onShowVoters: () => void;
}) {
  const [lastChoice, setLastChoice] = useState(selectedVote || options[0]?.value);
  const [holding, setHolding] = useState(false);
  const [holdComplete, setHoldComplete] = useState(false);
  const [instant, setInstant] = useState(false);
  const hintId = useId();
  const controlsRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const gestureRef = useRef<{
    pointerId: number;
    x: number;
    y: number;
    startedAt: number;
    completed: boolean;
    button: HTMLButtonElement;
  } | null>(null);
  const suppressClickRef = useRef(false);

  // Cache an externally changed vote before paint, keeping its label/color
  // available for the exit transition without an extra effect-driven render.
  if (selectedVote && selectedVote !== lastChoice) setLastChoice(selectedVote);

  useLayoutEffect(() => {
    if (instant && selectedVote) {
      controlsRef.current?.querySelector<HTMLButtonElement>('.text-card-vote-selected[data-current="true"]')
        ?.focus({ preventScroll: true });
    }
  }, [instant, selectedVote]);

  const clearHoldTimer = useCallback(() => {
    if (timerRef.current !== null) clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const finishHold = useCallback((cancelled: boolean, endedAt = performance.now()) => {
    const gesture = gestureRef.current;
    if (!gesture) return;
    clearHoldTimer();
    suppressClickRef.current = cancelled || gesture.completed ||
      endedAt - gesture.startedAt >= TAP_MAX_MS;
    if (controlsRef.current) controlsRef.current.dataset.suppressNextClick = String(suppressClickRef.current);
    // Clear first: releasing capture can synchronously fire lostpointercapture.
    gestureRef.current = null;
    setHolding(false);
    setHoldComplete(false);
    if (gesture.button.hasPointerCapture?.(gesture.pointerId)) {
      gesture.button.releasePointerCapture(gesture.pointerId);
    }
  }, [clearHoldTimer]);

  useEffect(() => {
    const cancel = () => finishHold(true);
    const onVisibilityChange = () => { if (document.hidden) cancel(); };
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      clearHoldTimer();
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [clearHoldTimer, finishHold]);

  const startHold = (event: PointerEvent<HTMLButtonElement>) => {
    if (!onUndo || !selectedVote || !event.isPrimary || event.button !== 0 || gestureRef.current) return;
    suppressClickRef.current = false;
    if (controlsRef.current) controlsRef.current.dataset.suppressNextClick = "false";
    setInstant(false);
    const button = event.currentTarget;
    gestureRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startedAt: event.timeStamp,
      completed: false,
      button,
    };
    button.setPointerCapture?.(event.pointerId);
    setHolding(true);
    timerRef.current = setTimeout(() => {
      const gesture = gestureRef.current;
      if (!gesture) return;
      timerRef.current = null;
      gesture.completed = true;
      suppressClickRef.current = true;
      // Keep the captured button mounted until finger-up. The two choices
      // cannot receive the release click and accidentally cast another vote.
      setHoldComplete(true);
      onUndo();
    }, HOLD_TO_UNDO_MS);
  };

  const moveHold = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > HOLD_MOVE_TOLERANCE) {
      finishHold(true);
    }
  };

  const endHold = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    if (event.pointerId === gestureRef.current?.pointerId) finishHold(cancelled, event.timeStamp);
  };

  const select = (event: MouseEvent<HTMLButtonElement>, value: string) => {
    if (selectedVote || holdComplete) return;
    setInstant(event.detail === 0);
    setLastChoice(value);
    onCommit(value);
  };

  const showVoters = (event: MouseEvent<HTMLButtonElement>) => {
    if (suppressClickRef.current && event.detail !== 0) {
      suppressClickRef.current = false;
      if (controlsRef.current) controlsRef.current.dataset.suppressNextClick = "false";
      return;
    }
    if (selectedVote) onShowVoters();
  };

  const showSelection = Boolean(selectedVote) || holdComplete;
  const displayedChoice = selectedVote || lastChoice;

  return (
    <div
      ref={controlsRef}
      className="text-card-votes"
      data-selected={showSelection}
      data-instant={instant}
      data-holding={holding}
      data-hold-complete={holdComplete}
      onPointerDownCapture={(event) => {
        if (event.isPrimary && !gestureRef.current) suppressClickRef.current = false;
      }}
      onClickCapture={(event) => {
        if (suppressClickRef.current && event.detail !== 0) {
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
          event.currentTarget.dataset.suppressNextClick = "false";
        }
      }}
    >
      <span id={hintId} className="sr-only">
        {onUndo ? "Tap to see votes. Hold to change your vote." : "Tap to see votes."}
      </span>
      <div className="text-card-votes__choices" inert={showSelection} aria-hidden={showSelection}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`text-card-vote-button play-vote-choice ${option.baseClass}`}
            aria-pressed={false}
            onClick={(event) => select(event, option.value)}
          >
            <span className="text-card-vote-emphasis-mask" aria-hidden="true">
              <span className="text-card-vote-emphasis" />
            </span>
            <span className="text-card-vote-label">{option.label}</span>
          </button>
        ))}
      </div>
      <div className="text-card-votes__selection" inert={!showSelection} aria-hidden={!showSelection}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`text-card-vote-button text-card-vote-selected ${option.selectedClass}`}
            data-current={displayedChoice === option.value}
            aria-hidden={displayedChoice !== option.value}
            tabIndex={displayedChoice === option.value ? 0 : -1}
            aria-pressed={true}
            aria-describedby={hintId}
            onClick={showVoters}
            onPointerDown={startHold}
            onPointerMove={moveHold}
            onPointerUp={(event) => endHold(event)}
            onPointerCancel={(event) => endHold(event, true)}
            onLostPointerCapture={(event) => endHold(event, true)}
            onContextMenu={(event) => { if (onUndo) event.preventDefault(); }}
          >
            <span className="text-card-vote-hold" aria-hidden="true" />
            <span className="text-card-vote-label">{option.selectedLabel || `You think this is ${option.label}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
