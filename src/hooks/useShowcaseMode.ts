"use client";

import { useSyncExternalStore } from "react";

const key = "dare-showcase-mode";
const eventName = "dare-showcase-mode-change";
const subscribe = (notify: () => void) => {
  window.addEventListener(eventName, notify);
  window.addEventListener("storage", notify);
  return () => { window.removeEventListener(eventName, notify); window.removeEventListener("storage", notify); };
};
const previewsAlwaysVisible = process.env.NEXT_PUBLIC_SHOW_ALL_PREVIEWS === "true";
const getSnapshot = () => previewsAlwaysVisible || window.localStorage.getItem(key) !== "off";
const getServerSnapshot = () => true;

export function useShowcaseMode() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function setShowcaseMode(enabled: boolean) {
  window.localStorage.setItem(key, enabled ? "on" : "off");
  window.dispatchEvent(new Event(eventName));
}
