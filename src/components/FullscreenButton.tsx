"use client";

import { useEffect, useState } from "react";

export function FullscreenButton() {
  const [active, setActive] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    setSupported(Boolean(document.documentElement.requestFullscreen));
    const sync = () => setActive(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  if (!supported) return null;

  return (
    <button
      type="button"
      aria-label={active ? "Exit full screen" : "Enter full screen"}
      onClick={() => {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void document.documentElement.requestFullscreen();
      }}
      style={{ position: "fixed", right: 16, top: "max(12px, env(safe-area-inset-top))", zIndex: 1000, minHeight: 44, padding: "8px 14px", border: "1px solid #ffffff55", borderRadius: 999, background: "#12151bee", color: "white", fontSize: 13, fontWeight: 700, cursor: "pointer" }}
    >
      {active ? "Exit full screen" : "Full screen"}
    </button>
  );
}
