"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

export function TextDeclarationDialog({ title, text, onClose }: {
  title: string;
  text: string;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div data-text-declaration-dialog className="fixed inset-0 flex items-center justify-center px-4 py-6 backdrop-blur-sm" style={{ position: "fixed", inset: 0, zIndex: 2147483647, backgroundColor: "rgba(0, 0, 0, 0.82)" }} onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[min(80dvh,640px)] w-full max-w-[500px] flex-col overflow-hidden rounded-[28px] border border-[#303236] bg-[#111214] text-[#f5f4f0] shadow-[0_24px_80px_rgba(0,0,0,0.55)]"
        style={{ position: "relative", zIndex: 1, fontFamily: '"Cinematic Outfit", Arial, sans-serif', backgroundColor: "#111214" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <h2 className="m-0 text-[15px] font-bold text-white/75">{title}</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close full text" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-[22px] leading-none text-white">×</button>
        </div>
        <p className="m-0 overflow-y-auto whitespace-pre-wrap break-words px-5 py-5 text-[clamp(20px,5.5vw,27px)] font-bold leading-[1.25]">{text}</p>
      </section>
    </div>,
    document.body,
  );
}
