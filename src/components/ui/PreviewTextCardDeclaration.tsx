"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { TextDeclarationDialog } from "./TextDeclarationDialog";

export function isClipped(node: HTMLElement) {
  const renderedStyle = getComputedStyle(node);
  const clamp = Number.parseInt(renderedStyle.webkitLineClamp, 10);
  const parsedLineHeight = Number.parseFloat(renderedStyle.lineHeight);
  const lineHeight = Number.isFinite(parsedLineHeight)
    ? parsedLineHeight
    : Number.parseFloat(renderedStyle.fontSize) * 1.2;
  const range = document.createRange();
  range.selectNodeContents(node);
  const renderedLineTops = new Set(
    Array.from(range.getClientRects())
      .filter((rect) => rect.width > 0.5 && rect.height > 0.5)
      .map((rect) => Math.round(rect.top)),
  );
  const clone = node.cloneNode(true) as HTMLElement;
  clone.removeAttribute("id");
  clone.dataset.measurementClone = "true";
  Object.assign(clone.style, {
    position: "absolute", visibility: "hidden", pointerEvents: "none",
    width: `${node.clientWidth}px`, height: "auto", maxHeight: "none",
    display: "block", overflow: "visible", WebkitLineClamp: "unset",
  });
  node.parentElement?.appendChild(clone);
  const fullHeight = Math.max(clone.scrollHeight, clone.getBoundingClientRect().height);
  const visibleHeight = Number.isFinite(clamp) && clamp > 0
    ? Math.min(node.clientHeight || lineHeight * clamp, lineHeight * clamp)
    : node.clientHeight;
  const fontSize = Number.parseFloat(renderedStyle.fontSize) || 16;
  const estimatedLineCapacity = Math.max(1, Math.floor(node.clientWidth / (fontSize * 0.48)));
  const exceedsEstimatedClamp = Number.isFinite(clamp) && clamp > 0 &&
    (node.textContent?.trim().length || 0) > estimatedLineCapacity * clamp;
  const clipped = exceedsEstimatedClamp ||
    (Number.isFinite(clamp) && clamp > 0 && renderedLineTops.size > clamp) ||
    fullHeight > visibleHeight + 2 || node.scrollWidth > node.clientWidth + 1;
  clone.remove();
  return clipped;
}

/** Keep authored text intact while colouring its closing phrase. */
export function titleParts(text: string) {
  const words = Array.from(text.matchAll(/\S+/g));
  const sentenceEnd = /[.!?]["'”’]?\s+/.exec(text);
  if (sentenceEnd && text.length <= 100) {
    const splitAt = sentenceEnd.index + sentenceEnd[0].length;
    const rest = text.slice(splitAt);
    if ((rest.match(/\S+/g)?.length ?? 0) >= 2) {
      return { setup: text.slice(0, splitAt), body: "", accent: rest };
    }
  }
  if (words.length < 6 || text.length > 140) {
    const accentAt = words[Math.max(0, words.length - 2)]?.index ?? 0;
    return { setup: "", body: text.slice(0, accentAt), accent: text.slice(accentAt) };
  }
  const setupAt = words[Math.min(3, words.length - 4)].index!;
  const accentAt = words[words.length - (words.length >= 10 ? 3 : 2)].index!;
  return { setup: text.slice(0, setupAt), body: text.slice(setupAt, accentAt), accent: text.slice(accentAt) };
}

export function PreviewTextCardDeclaration({ text, accent, children, footer }: {
  text: string; accent: string; children?: ReactNode; footer?: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const copyRef = useRef<HTMLParagraphElement>(null);
  const [expanded, setExpanded] = useState<{ title: string; text: string } | null>(null);
  const parts = titleParts(text);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const copy = copyRef.current;
    if (!section || !copy) return;
    let frame = 0;
    let disposed = false;
    const fit = () => {
      if (!section.clientWidth || !section.clientHeight) return;
      // The card owns a fixed type scale and layout. Only detect overflow here;
      // authored copy never changes the statement's size or vertical position.
      copy.style.removeProperty("font-size");
      copy.style.removeProperty("margin-top");
      copy.style.removeProperty("overflow-wrap");
      const titleClipped = isClipped(copy);
      copy.dataset.truncated = String(titleClipped);
      copy.setAttribute("aria-label", titleClipped ? "Show full statement" : "Statement");
      if (titleClipped) copy.setAttribute("role", "button");
      else copy.removeAttribute("role");
      copy.tabIndex = titleClipped ? 0 : -1;
      for (const stakeCopy of section.querySelectorAll<HTMLElement>(".deal-stake-copy")) {
        const clipped = isClipped(stakeCopy);
        stakeCopy.dataset.truncated = String(clipped);
        stakeCopy.tabIndex = clipped ? 0 : -1;
        if (clipped) stakeCopy.setAttribute("role", "button");
        else stakeCopy.removeAttribute("role");
        stakeCopy.setAttribute("aria-label", clipped ? "Show full outcome" : "Outcome");
      }
      section.dataset.textOverflow = "false";
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    const observer = new ResizeObserver(schedule);
    const textObserver = new MutationObserver((records) => {
      if (records.every((record) => record.type === "childList" &&
        [...record.addedNodes, ...record.removedNodes].every((node) =>
          node instanceof HTMLElement && node.dataset.measurementClone === "true"))) return;
      schedule();
    });
    observer.observe(section);
    for (const child of Array.from(section.children)) if (child !== copy) observer.observe(child);
    textObserver.observe(section, { childList: true, characterData: true, subtree: true });
    fit();
    void document.fonts.ready.then(() => { if (!disposed) schedule(); });
    return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); textObserver.disconnect(); };
  }, [text, children, footer]);

  const openIfClipped = (target: EventTarget) => {
    if (!(target instanceof Element)) return;
    const item = target.closest<HTMLElement>(".cinematic-declaration-copy, .deal-stake-copy");
    if (item?.dataset.truncated !== "true") return;
    setExpanded({ title: item.classList.contains("deal-stake-copy") ? "Full outcome" : "Full statement", text: item.textContent?.trim() || text });
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const item = event.target instanceof Element ? event.target.closest<HTMLElement>(".cinematic-declaration-copy, .deal-stake-copy") : null;
    if (item?.dataset.truncated !== "true") return;
    event.preventDefault();
    event.stopPropagation();
    openIfClipped(event.target);
  };

  return (
    <section ref={sectionRef} className="text-card-declaration cinematic-text-declaration" data-cinematic-declaration onClick={(event) => { if ((event.target as Element).closest("[data-truncated='true']")) { event.stopPropagation(); openIfClipped(event.target); } }} onKeyDown={onKeyDown}>
      <p ref={copyRef} className="cinematic-declaration-copy">
        {parts.setup && <span className="cinematic-declaration-setup">{parts.setup}</span>}
        {parts.body && <span className="cinematic-declaration-body">{parts.body}</span>}
        <span className="cinematic-declaration-accent" style={{ color: accent }}>{parts.accent}</span>
      </p>
      {children}
      {footer && <p className="cinematic-declaration-footer">{footer}</p>}
      {expanded && <TextDeclarationDialog title={expanded.title} text={expanded.text} onClose={() => setExpanded(null)} />}
    </section>
  );
}
