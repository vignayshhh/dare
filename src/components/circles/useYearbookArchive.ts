"use client";

import { useEffect, useState } from "react";
import { circleMemoriesService } from "@/middleware/services/circle-memories.service";
import { circlesService } from "@/middleware/services/circles.service";

export type YearbookMoment = { id: string; title: string; description: string; date: string; mediaUrl: string; kind: "event" | "album" };

export function useYearbookArchive(circleId: string | null) {
  const [moments, setMoments] = useState<YearbookMoment[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!circleId) return;
    const id = circleId;
    let active = true;
    async function albums() {
      const result: YearbookMoment[] = [];
      for (let offset = 0; active; offset += 50) {
        const page = await circleMemoriesService.list(id, 50, offset);
        for (const album of page) {
          if (album.visibility !== "circle") continue;
          result.push({ id: "album:" + album.id, kind: "album", title: album.title, description: album.description, date: album.createdAt, mediaUrl: album.coverUrl || "" });
        }
        if (page.length < 50) break;
      }
      return result;
    }
    async function events(): Promise<YearbookMoment[]> {
      const rows = await circlesService.events(id);
      return rows.flatMap(event => event.completedAt ? [{ id: "event:" + event.id, kind: "event" as const, title: event.name, description: event.description, date: event.startsAt || event.completedAt, mediaUrl: "" }] : []);
    }
    void Promise.allSettled([albums(), events()]).then(results => {
      if (!active) return;
      setMoments(results.flatMap(result => result.status === "fulfilled" ? result.value : []));
      setUnavailable(results.some(result => result.status === "rejected"));
    });
    return () => { active = false; };
  }, [circleId, attempt]);
  return { moments, unavailable, retry: () => setAttempt(n => n + 1) };
}
