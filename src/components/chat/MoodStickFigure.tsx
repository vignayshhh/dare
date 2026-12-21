import type { CSSProperties } from "react";
import { Avatar } from "../ui/Avatar";

export type MoodFigureKind = "Angry" | "Sad" | "Irritated" | "Drained";

export const MOOD_FIGURE_DETAILS: Record<MoodFigureKind, { accent: string; line: string }> = {
  Angry: { accent: "#ff6b69", line: "A little space before the sparks fly." },
  Sad: { accent: "#a8c7f5", line: "A little quiet feels good right now." },
  Irritated: { accent: "#edc27d", line: "Taking five before the eye roll wins." },
  Drained: { accent: "#b7b1cf", line: "Running on one percent. Back soon." },
};

export function MoodStickFigure({ mood, avatar, name, hero = false }: { mood: MoodFigureKind; avatar: string; name: string; hero?: boolean }) {
  const body = {
    Angry: "M48 57 L48 86 M48 64 L24 75 L18 65 M48 64 L72 75 L78 65 M48 86 L31 109 L19 107 M48 86 L66 109 L78 107",
    Sad: "M48 57 Q39 73 47 87 M45 67 L29 84 L22 89 M45 67 L60 82 L67 88 M47 87 L32 109 L22 110 M47 87 L59 107 L70 110",
    Irritated: "M48 57 L48 88 M48 69 L28 78 L54 83 M48 69 L68 78 L43 83 M48 88 L35 110 M48 88 L61 110",
    Drained: "M48 57 Q51 76 45 88 M47 68 L29 83 L20 82 M47 68 L65 83 L74 81 M45 88 L30 110 M45 88 L61 108",
  }[mood];
  const flair = {
    Angry: "M18 38l-7-9 9 2-5-10 M77 34l9-9-10 2 5-12 M12 57l-8 1 M84 56l8 1",
    Sad: "M20 16c2-7 13-8 17-2 7-4 15 1 14 8 M22 27l-3 8 M36 28l-3 8 M48 28l-3 8",
    Irritated: "M70 20c12-7 19 6 9 10-7 3-10-5-4-7 M80 40l9-2 M16 47l-8-4",
    Drained: "M69 18h19v10H69z M88 21h3v4 M73 21h4 M16 30l5-4 2 4 5-5",
  }[mood];
  return <div className={`sample-mood-figure${hero ? " is-hero" : ""}`} data-mood={mood.toLowerCase()} style={{ "--mood-accent": MOOD_FIGURE_DETAILS[mood].accent } as CSSProperties} aria-hidden="true">
    <span className="sample-mood-head"><Avatar src={avatar} alt={name} size={hero ? 68 : 42} disableRealtime /></span>
    <svg className="sample-mood-body" viewBox="0 0 96 120" fill="none" aria-hidden="true"><path d={body} stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
    <svg className="sample-mood-flair" viewBox="0 0 96 120" fill="none" aria-hidden="true"><path d={flair} stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
  </div>;
}
