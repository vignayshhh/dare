"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";

export type TextCardOption = {
  label: string;
  onSelect?: () => void;
  disabled?: boolean;
  icon?: ReactNode;
};

export function TextCardOptions({ items }: { items: TextCardOption[] }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={menuRef} className="pointer-events-auto relative z-50">
      <button
        type="button"
        aria-label="Card options"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
        className="grid h-10 w-10 place-items-center rounded-full text-white/75 transition-[color,transform] duration-150 hover:text-white active:scale-95"
      >
        <MoreHorizontal size={22} strokeWidth={2.5} />
      </button>
      {open ? (
        <div role="menu" aria-label="Card options" className="absolute right-0 top-12 w-[218px] overflow-hidden rounded-[18px] border border-white/12 bg-[#101214]/98 p-1.5 shadow-[0_24px_64px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.07)] backdrop-blur-xl">
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={(event) => {
                event.stopPropagation();
                item.onSelect?.();
                setOpen(false);
              }}
              className="flex min-h-11 w-full items-center gap-3 rounded-[13px] px-3 text-left text-[13px] font-extrabold text-white transition-colors hover:bg-white/[0.07] disabled:text-white/45"
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
