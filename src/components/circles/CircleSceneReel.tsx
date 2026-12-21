"use client";

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import "./circle-scene-reel.css";

export function CircleSceneReel({ children, label, className = "" }: { children: ReactNode; label: string; className?: string }) {
  const railRef = useRef<HTMLDivElement>(null);
  const pauseUntilRef = useRef(0);
  const [visible, setVisible] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [active, setActive] = useState(0);
  const count = Children.count(children);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && entry.intersectionRatio >= 0.55), { threshold: [0, 0.55, 1] });
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  const nearestIndex = useCallback((rail: HTMLDivElement) => {
    const cards = Array.from(rail.children) as HTMLElement[];
    if (!cards.length) return 0;
    const origin = cards[0].offsetLeft;
    return cards.reduce((best, card, index) => Math.abs(card.offsetLeft - origin - rail.scrollLeft) < Math.abs(cards[best].offsetLeft - origin - rail.scrollLeft) ? index : best, 0);
  }, []);

  useEffect(() => {
    if (!visible || reduceMotion || count < 2) return;
    const timer = window.setInterval(() => {
      const rail = railRef.current;
      if (!rail || document.visibilityState !== "visible" || Date.now() < pauseUntilRef.current) return;
      const cards = Array.from(rail.children) as HTMLElement[];
      if (cards.length < 2) return;
      const next = (nearestIndex(rail) + 1) % cards.length;
      rail.scrollTo({ left: cards[next].offsetLeft - cards[0].offsetLeft, behavior: "smooth" });
      setActive(next);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [count, nearestIndex, reduceMotion, visible]);

  const pauseForTouch = () => { pauseUntilRef.current = Date.now() + 8000; };

  return <div className={`circle-scene-reel ${className}`}>
    <div ref={railRef} className="circle-scene-reel-track" aria-label={label} onTouchStart={pauseForTouch} onPointerDown={pauseForTouch} onWheel={pauseForTouch} onScroll={(event) => setActive(nearestIndex(event.currentTarget))}>
      {children}
    </div>
    {count > 1 && <div className="circle-scene-reel-position" aria-hidden="true">{Array.from({ length: count }, (_, index) => <span key={index} className={index === active ? "active" : ""} />)}</div>}
  </div>;
}
