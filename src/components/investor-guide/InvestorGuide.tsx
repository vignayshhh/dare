"use client";

import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Pause, Play, X } from "lucide-react";
import styles from "./InvestorGuide.module.css";

export type InvestorGuideMode = "off" | "intro" | "active" | "paused" | "complete";

export type InvestorGuideSnapshot = {
  mode: InvestorGuideMode;
  stepId: string | null;
  scenario: Record<string, string | boolean | number>;
  returnScreen?: string;
};

export type InvestorGuideStep = {
  id: string;
  target: string;
  eyebrow: string;
  title: string;
  body: string;
  placement?: "top" | "bottom" | "auto";
  continueLabel?: string;
  allowBack?: boolean;
};

type UseInvestorGuideOptions = {
  storageKey?: string;
  initialStepId?: string | null;
  initialScenario?: InvestorGuideSnapshot["scenario"];
};

const DEFAULT_STORAGE_KEY = "dare-investor-guide";

function readSnapshot(storageKey: string): InvestorGuideSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.sessionStorage.getItem(storageKey);
    if (!value) return null;
    const parsed = JSON.parse(value) as InvestorGuideSnapshot;
    if (!parsed || typeof parsed !== "object" || !parsed.mode) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function useInvestorGuide({
  storageKey = DEFAULT_STORAGE_KEY,
  initialStepId = null,
  initialScenario = {},
}: UseInvestorGuideOptions = {}) {
  const [snapshot, setSnapshot] = useState<InvestorGuideSnapshot>(() =>
    readSnapshot(storageKey) ?? {
      mode: "off",
      stepId: initialStepId,
      scenario: initialScenario,
    },
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (snapshot.mode === "off") {
      window.sessionStorage.removeItem(storageKey);
      return;
    }
    window.sessionStorage.setItem(storageKey, JSON.stringify(snapshot));
  }, [snapshot, storageKey]);

  const start = useCallback((stepId = initialStepId) => {
    setSnapshot((current) => ({ ...current, mode: "intro", stepId }));
  }, [initialStepId]);
  const activate = useCallback(() => setSnapshot((current) => ({ ...current, mode: "active" })), []);
  const pause = useCallback(() => setSnapshot((current) => ({ ...current, mode: "paused" })), []);
  const resume = useCallback(() => setSnapshot((current) => ({ ...current, mode: "active" })), []);
  const setStep = useCallback((stepId: string | null) => {
    setSnapshot((current) => ({ ...current, stepId }));
  }, []);
  const updateScenario = useCallback((patch: InvestorGuideSnapshot["scenario"]) => {
    setSnapshot((current) => ({ ...current, scenario: { ...current.scenario, ...patch } }));
  }, []);
  const complete = useCallback(() => setSnapshot((current) => ({ ...current, mode: "complete" })), []);
  const exit = useCallback(() => setSnapshot({ mode: "off", stepId: null, scenario: {} }), []);
  const replay = useCallback((stepId = initialStepId) => {
    setSnapshot({ mode: "active", stepId, scenario: initialScenario });
  }, [initialScenario, initialStepId]);

  return { snapshot, start, activate, pause, resume, setStep, updateScenario, complete, exit, replay };
}

type InvestorGuideOverlayProps = {
  active: boolean;
  step: InvestorGuideStep | null;
  stepNumber: number;
  stepCount: number;
  onBack?: () => void;
  onContinue?: () => void;
  onPause: () => void;
  onExit: () => void;
  children?: ReactNode;
};

type TargetBox = { top: number; left: number; width: number; height: number };

export function InvestorGuideOverlay({
  active,
  step,
  stepNumber,
  stepCount,
  onBack,
  onContinue,
  onPause,
  onExit,
  children,
}: InvestorGuideOverlayProps) {
  const [targetBox, setTargetBox] = useState<TargetBox | null>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const measureTarget = useCallback(() => {
    if (!step || typeof document === "undefined") return setTargetBox(null);
    const target = document.querySelector<HTMLElement>(`[data-investor-target="${step.target}"]`);
    if (!target) return setTargetBox(null);
    const rect = target.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return setTargetBox(null);
    setTargetBox({ top: rect.top, left: rect.left, width: rect.width, height: rect.height });
  }, [step]);

  useLayoutEffect(() => {
    if (!active) return;
    measureTarget();
    const refresh = () => measureTarget();
    window.addEventListener("resize", refresh);
    window.addEventListener("scroll", refresh, true);
    return () => {
      window.removeEventListener("resize", refresh);
      window.removeEventListener("scroll", refresh, true);
    };
  }, [active, measureTarget]);

  useEffect(() => {
    if (!active) return;
    previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = window.setTimeout(() => calloutRef.current?.focus(), 0);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onPause();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKeyDown);
      previousFocus.current?.focus();
    };
  }, [active, onPause]);

  const calloutStyle = useMemo(() => {
    if (!targetBox) return { bottom: "max(24px, env(safe-area-inset-bottom))", left: "16px", right: "16px" };
    const below = targetBox.top + targetBox.height + 18;
    const shouldPlaceAbove = step?.placement === "top" || (step?.placement !== "bottom" && below > window.innerHeight - 160);
    return shouldPlaceAbove
      ? { bottom: `${Math.max(16, window.innerHeight - targetBox.top + 18)}px`, left: "16px", right: "16px" }
      : { top: `${Math.max(16, below)}px`, left: "16px", right: "16px" };
  }, [step?.placement, targetBox]);

  if (!active || !step || typeof document === "undefined") return null;

  return createPortal(
    <div className={styles.root} data-investor-guide-overlay="true">
      {targetBox ? (
        <div
          className={styles.spotlight}
          aria-hidden="true"
          style={{ top: targetBox.top - 8, left: targetBox.left - 8, width: targetBox.width + 16, height: targetBox.height + 16 }}
        />
      ) : null}
      <div
        ref={calloutRef}
        className={styles.callout}
        style={calloutStyle}
        tabIndex={-1}
        role="dialog"
        aria-modal="false"
        aria-label={`Investor walkthrough: ${step.title}`}
      >
        <div className={styles.topline}>
          <span>{step.eyebrow}</span>
          <span>{stepNumber} / {stepCount}</span>
        </div>
        <button className={styles.exit} type="button" onClick={onExit} aria-label="Exit investor walkthrough">
          <X size={18} aria-hidden="true" />
        </button>
        <h2>{step.title}</h2>
        <p>{step.body}</p>
        <p className={styles.direction}><span aria-hidden="true">↑</span> Tap the highlighted area, or continue.</p>
        {children}
        <div className={styles.actions}>
          {step.allowBack && onBack ? <button type="button" onClick={onBack}><ArrowLeft size={16} aria-hidden="true" /> Back</button> : <span />}
          <button type="button" onClick={onPause}><Pause size={15} aria-hidden="true" /> Pause</button>
          {onContinue ? <button className={styles.primary} type="button" onClick={onContinue}>{step.continueLabel ?? "Continue"}<Play size={15} aria-hidden="true" /></button> : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
