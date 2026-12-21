import { resetCircleState } from "./resetCircleState";
import { create } from "zustand";
import {
  circlesService,
  type Circle,
} from "@/middleware/services/circles.service";
import { setActiveCircleId } from "@/lib/circleContext";

type State = {
  userId: string | null;
  circles: Circle[];
  activeId: string | null;
  ready: boolean;
  error: string;
  pickerOpen: boolean;
  restore: (userId: string) => void;
  load: (userId: string) => Promise<void>;
  select: (id: string) => Promise<void>;
  showPicker: (open: boolean) => void;
};
const cacheKey = (userId: string) => `dare-circles-cache:${userId}`;

function saveCircles(userId: string, circles: Circle[], activeId: string | null) {
  try {
    localStorage.setItem(
      cacheKey(userId),
      JSON.stringify({ circles, activeId }),
    );
  } catch {
    // Browsers with disabled or full storage can still load Circles normally.
  }
}

export const useCirclesStore = create<State>((set, get) => ({
  userId: null,
  circles: [],
  activeId: null,
  ready: false,
  error: "",
  pickerOpen: false,
  restore(userId) {
    if (get().userId === userId && get().ready) return;
    let cached: { circles?: Circle[]; activeId?: string | null } | null = null;
    try {
      cached = JSON.parse(localStorage.getItem(cacheKey(userId)) || "null");
    } catch {
      return;
    }
    const circles = cached?.circles;
    const activeId = cached?.activeId;
    if (
      !Array.isArray(circles) ||
      !circles.every(
        (circle) =>
          circle &&
          typeof circle.id === "string" &&
          Array.isArray(circle.members),
      ) ||
      typeof activeId !== "string" ||
      !circles.some((circle) => circle.id === activeId)
    ) return;
    // Restored settings can be stale after an owner changes Darren while this
    // device is away. Wait for the normal Circle refresh before analyzing chat.
    setActiveCircleId(activeId);
    set({ userId, circles: circles.map(circle => ({ ...circle, darrenEnabled: false })), activeId, ready: true, error: "" });
  },
  async load(userId) {
    if (get().userId !== userId) {
      setActiveCircleId(null);
      set({ userId, circles: [], activeId: null, ready: false });
    }
    try {
      const circles = await circlesService.list();
      if (get().userId !== userId) return;
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(`dare-active-circle:${userId}`);
      } catch {}
      const activeId =
        circles.find((c) => c.id === (get().activeId || saved))?.id ||
        circles[0]?.id ||
        null;
      if (get().activeId !== activeId) {
        set({ ready: false });
        await resetCircleState();
      }
      setActiveCircleId(activeId);
      set({ circles, activeId, ready: true, error: "" });
      saveCircles(userId, circles, activeId);
    } catch (e) {
      if (get().userId !== userId) return;
      set({
        error: e instanceof Error ? e.message : "Could not load your Circles.",
        ready: get().ready,
      });
    }
  },
  async select(id) {
    if (!get().circles.some((c) => c.id === id)) return;
    set({ ready: false });
    setActiveCircleId(null);
    await resetCircleState();
    setActiveCircleId(id);
    try {
      localStorage.setItem(`dare-active-circle:${get().userId}`, id);
    } catch {}
    set({ activeId: id, pickerOpen: false, ready: true });
    const userId = get().userId;
    if (userId) saveCircles(userId, get().circles, id);
  },
  showPicker: (pickerOpen) => set({ pickerOpen }),
}));
