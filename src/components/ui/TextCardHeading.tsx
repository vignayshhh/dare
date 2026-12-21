"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Avatar } from "./Avatar";
import { CardSource } from './CardSource';
import { type CardSourceRef } from '@/lib/cardSource';
import { PreviewTextCardDeclaration, isClipped } from "./PreviewTextCardDeclaration";
import { TextDeclarationDialog } from "./TextDeclarationDialog";
import "./cinematic-text-preview.css";

export function TextCardHeading({ author, category, action, accent, source, cardId, table = 'drama_posts', optionsMenu }: {
  author: { id: string; name: string; avatar?: string; username?: string };
  category: string; action: string; accent: string; createdAt: string; deadline?: string; now?: number;
  source?: CardSourceRef; cardId?: string; table?: 'drama_posts' | 'truths'; optionsMenu?: ReactNode;
}) {
  return (
    <header className="text-card-heading relative mb-4 flex shrink-0 items-start gap-3 pt-1">
      <div className="shrink-0">
        <Avatar src={author.avatar || ""} alt={author.name} size={48} fallbackText={author.name.charAt(0)} userId={author.id} username={author.username} disableRealtime />
      </div>
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-[17px] font-extrabold leading-tight text-white">{author.name}</p>
        <p className="text-card-subtitle m-0 mt-1 text-[15px] leading-[1.4] text-white/70">
          {action} <strong className="font-extrabold" style={{ color: accent }}>{category}</strong>
          {source && cardId ? <> <CardSource source={source} cardId={cardId} table={table} accent={accent} inline /></> : null}
        </p>
      </div>
      {optionsMenu ? <div className="relative z-50 shrink-0">{optionsMenu}</div> : null}
    </header>
  );
}

type TextCardDeclarationProps = {
  text: string; accent: string; footer?: string; children?: ReactNode; compact?: boolean; media?: boolean; preview?: boolean; cinematic?: boolean; fixedPlayLayout?: boolean;
  onTextClick?: () => void; textTruncated?: boolean;
};

export function TextCardDeclaration(props: TextCardDeclarationProps) {
  if (props.cinematic && !props.media) return <PreviewTextCardDeclaration {...props} />;
  return <StandardTextCardDeclaration {...props} />;
}

function StandardTextCardDeclaration({ text, accent, footer, children, compact = false, media = false, preview = false, fixedPlayLayout = false, onTextClick, textTruncated = false }: {
  text: string; accent: string; footer?: string; children?: ReactNode; compact?: boolean; media?: boolean; preview?: boolean; fixedPlayLayout?: boolean;
  onTextClick?: () => void; textTruncated?: boolean;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const textRef = useRef<HTMLParagraphElement>(null);
  const [ownTruncated, setOwnTruncated] = useState(false);
  const [expanded, setExpanded] = useState<{ title: string; text: string } | null>(null);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const paragraph = textRef.current;
    if (!section || !paragraph) return;
    // Conversation questions keep a stable scale alongside the reply.
    // They must not expand to fill spare card height like declarations.
    if (fixedPlayLayout || (compact && !media)) {
      paragraph.style.removeProperty("font-size");
      section.style.removeProperty("min-height");
      return;
    }
    const parent = section.parentElement;
    if (!parent) return;
    let frame = 0;
    let disposed = false;
    const fit = () => {
      if (!section.clientWidth || !parent.clientHeight) return;
      const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const pureTextPreview = preview && !media;
      const minimum = (media ? 1.28 : pureTextPreview ? 1.68 : 1.52) * rootSize;
      const maximum = ((media ? (compact ? 1.9 : text.length <= 35 ? 2.3 : text.length <= 80 ? 2.1 : 1.85) : text.length <= 35 ? 3.05 : text.length <= 80 ? 2.75 : text.length <= 140 ? 2.35 : 2) + (media ? 0.12 : 0.2) + (pureTextPreview ? 0.2 : 0)) * rootSize;
      const style = getComputedStyle(section);
      const parentStyle = getComputedStyle(parent);
      const gap = parseFloat(parentStyle.rowGap) || 0;
      const siblings = Array.from(parent.children).filter((node) => node !== section && getComputedStyle(node).position !== "absolute");
      const reserved = siblings.reduce((sum, node) => {
        const css = getComputedStyle(node);
        return sum + node.getBoundingClientRect().height + (parseFloat(css.marginTop) || 0) + (parseFloat(css.marginBottom) || 0);
      }, 0) + gap * siblings.length;
      const parentPadding = (parseFloat(parentStyle.paddingTop) || 0) + (parseFloat(parentStyle.paddingBottom) || 0);
      const sectionMargins = (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
      const available = Math.max(0, parent.clientHeight - parentPadding - reserved - sectionMargins - 4);
      const extras = Array.from(section.children).filter((node) => node !== paragraph).reduce((sum, node) => {
        const css = getComputedStyle(node);
        return sum + node.getBoundingClientRect().height + (parseFloat(css.marginTop) || 0) + (parseFloat(css.marginBottom) || 0);
      }, 0) + (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      paragraph.style.fontSize = minimum + "px";
      const minimumHeight = paragraph.clientHeight;
      section.style.minHeight = Math.ceil(minimumHeight + extras) + "px";
      const budget = Math.max(minimumHeight, available - extras);
      let low = minimum;
      let high = maximum;
      for (let step = 0; step < 8; step += 1) {
        const size = (low + high) / 2;
        paragraph.style.fontSize = size + "px";
        if (paragraph.clientHeight <= budget && paragraph.scrollWidth <= paragraph.clientWidth + 1) low = size;
        else high = size;
      }
      paragraph.style.fontSize = Math.floor(low * 10) / 10 + "px";
      const lineHeight = parseFloat(getComputedStyle(paragraph).lineHeight) || low;
      const lines = Math.max(1, Math.round(paragraph.getBoundingClientRect().height / lineHeight));
      section.style.setProperty("--declaration-panel-gap", `${Math.max(6, Math.min(14, 18 - lines * 2))}px`);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(parent);
    for (const node of Array.from(parent.children)) {
      if (node !== section) observer.observe(node);
    }
    fit();
    void document.fonts.ready.then(() => { if (!disposed) schedule(); });
    return () => { disposed = true; observer.disconnect(); cancelAnimationFrame(frame); };
  }, [text, footer, children, compact, media, preview, fixedPlayLayout]);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const paragraph = textRef.current;
    if (!section || !paragraph) return;
    let frame = 0;
    let disposed = false;
    const measure = () => {
      const clipped = isClipped(paragraph);
      setOwnTruncated((previous) => previous === clipped ? previous : clipped);
      section.querySelectorAll<HTMLElement>(".deal-stake-copy").forEach((stake) => {
        const stakeClipped = isClipped(stake);
        stake.dataset.truncated = String(stakeClipped);
        stake.tabIndex = stakeClipped ? 0 : -1;
        if (stakeClipped) stake.setAttribute("role", "button");
        else stake.removeAttribute("role");
        stake.setAttribute("aria-label", stakeClipped ? "Show full outcome" : "Outcome");
      });
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    observer.observe(paragraph);
    measure();
    void document.fonts.ready.then(() => { if (!disposed) schedule(); });
    return () => { disposed = true; observer.disconnect(); cancelAnimationFrame(frame); };
  }, [text, children, footer, compact, media, onTextClick]);
  const effectiveTruncated = textTruncated || ownTruncated;
  const openText = () => onTextClick ? onTextClick() : setExpanded({ title: compact ? "Full question" : "Full statement", text });
  const openStake = (target: EventTarget) => {
    const stake = target instanceof Element ? target.closest<HTMLElement>(".deal-stake-copy[data-truncated='true']") : null;
    if (stake) setExpanded({ title: "Full outcome", text: stake.textContent?.trim() || "" });
    return Boolean(stake);
  };
  // Preserve the exact authored text; colour its final short phrase only.
  const phrase = text.match(/^([\s\S]*?)(\S+(?:\s+\S+){0,2}\s*)$/);
  return (
    <section ref={sectionRef} onClick={(event) => { if (openStake(event.target)) event.stopPropagation(); }} onKeyDown={(event) => { if ((event.key === "Enter" || event.key === " ") && event.target instanceof Element && event.target.matches(".deal-stake-copy[data-truncated='true']")) { event.preventDefault(); event.stopPropagation(); openStake(event.target); } }} className={`${compact || media ? "text-card-declaration mb-2 shrink-0 px-1 pb-1 text-left" : "text-card-declaration mb-4 shrink-0 px-1 pb-3 text-left"}${fixedPlayLayout ? " text-card-declaration--fixed-play" : ""}`}>
      <span aria-hidden="true" className={compact ? "block h-7 select-none font-serif text-[44px] leading-none" : "block h-9 select-none font-serif text-[64px] leading-none"} style={{ color: accent }}>“</span>
      <p ref={textRef} role={effectiveTruncated ? "button" : undefined} tabIndex={effectiveTruncated ? 0 : undefined} aria-label={effectiveTruncated ? (compact ? "Show full question" : "Show full statement") : undefined} data-truncated={effectiveTruncated} onClick={effectiveTruncated ? (event) => { event.stopPropagation(); openText(); } : undefined} onKeyDown={effectiveTruncated ? (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); openText(); } } : undefined} className={compact ? "standard-text-card-copy standard-text-card-copy--compact m-0 text-[clamp(27px,7.9vw,34px)] font-bold leading-[1.16] tracking-[-0.025em] text-white [overflow-wrap:anywhere]" : "standard-text-card-copy m-0 text-[clamp(24px,6.9vw,32px)] font-black leading-[1.08] tracking-[-0.035em] text-white [overflow-wrap:anywhere]"}>{phrase ? <>{phrase[1]}<span style={{ color: accent }}>{phrase[2]}</span></> : text}</p>
      {children}
      {footer ? <p className="mb-0 mt-5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/55">{footer}</p> : null}
      {expanded && <TextDeclarationDialog title={expanded.title} text={expanded.text} onClose={() => setExpanded(null)} />}
    </section>
  );
}
