"use client";

import { useEffect, useState } from "react";
import { House, Copy, MessageCircle, Plus, UsersRound, type LucideIcon } from "lucide-react";

export type BottomNavigationScreen = "feed" | "main" | "chat-list" | "circle";

interface BottomNavigationProps {
  currentScreen: BottomNavigationScreen;
  onScreenChange: (screen: BottomNavigationScreen) => void;
  onCreateClick: () => void;
}

interface NavItem {
  id: BottomNavigationScreen | "create";
  label: string;
  icon: LucideIcon;
}

/** Icon-only mobile navigation with one predictable Create action. */
export function BottomNavigation({ currentScreen, onScreenChange, onCreateClick }: BottomNavigationProps) {
  const [isAppModalOpen, setIsAppModalOpen] = useState(false);

  useEffect(() => {
    const sync = () => setIsAppModalOpen(Boolean(document.querySelector(".app-modal-backdrop")));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  const items: NavItem[] = [
    { id: "feed", label: "Feed", icon: House },
    { id: "main", label: "Play", icon: Copy },
    { id: "create", label: "Create", icon: Plus },
    { id: "chat-list", label: "Chats", icon: MessageCircle },
    { id: "circle", label: "Circle", icon: UsersRound },
  ];

  return (
    <nav aria-label="Primary navigation" className="dare-bottom-nav app-bottom-nav app-bottom-nav-motion fixed bottom-0 left-0 right-0 z-[9999] flex justify-center" style={{ pointerEvents: "none", paddingBottom: 0 }}>
      <div className="dare-bottom-nav-surface relative flex w-full items-center overflow-visible border-t border-white/[0.07]" style={{ pointerEvents: isAppModalOpen ? "none" : "auto", padding: "10px 12px calc(10px + var(--safe-area-bottom))" }}>
        <div className="grid w-full items-center" style={{ minHeight: 52 }}>
          <div className="relative grid w-full items-center" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
            {items.map((item) => {
              const Icon = item.icon;
              const create = item.id === "create";
              const active = item.id === currentScreen;
              return <button key={item.id} type="button" aria-label={item.label} aria-current={active ? "page" : undefined} onClick={() => create ? onCreateClick() : onScreenChange(item.id as BottomNavigationScreen)} className="dare-bottom-nav-button app-pressable group relative flex min-h-[52px] min-w-0 items-center justify-center px-1 py-1 transition-transform duration-200 ease-out active:scale-[0.96]">
                <span data-active={active} className={`dare-bottom-nav-icon relative flex items-center justify-center transition-[color,filter,transform] duration-200 ease-out ${create ? "h-11 w-11 rounded-[13px] bg-white text-[#0b0d0c] group-hover:-translate-y-0.5 group-active:translate-y-0" : active ? "text-white" : "text-white/70 group-hover:text-white/90"}`}>
                  <Icon size={create ? 25 : 27} strokeWidth={create ? 2.4 : active ? 2.2 : 1.8} fill={item.id === "feed" && active ? "currentColor" : "none"} style={item.id === "main" ? { transform: "rotate(-12deg)" } : undefined} />
                </span>
              </button>;
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
