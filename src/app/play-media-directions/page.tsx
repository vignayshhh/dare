"use client";

import { useEffect } from "react";
import {
  Home,
  Layers3,
  MessageCircle,
  Plus,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { PromiseTugFigures } from "@/components/circles/PromiseTugFigures";
import "./play-media-directions.css";

const directions = [
  {
    id: "poster",
    className: "is-poster",
    image: "/images/dare-previews/karaoke.png",
    author: "Mira · preview",
    action: "made a Promise based on a post",
    lead: "I will finally book",
    accent: "our Goa tickets.",
    positive: "WILL KEEP",
    negative: "WILL BREAK",
    colors: ["#c4b5fd", "#fb7185"] as [string, string],
  },
  {
    id: "split",
    className: "is-split",
    image: "/images/circle/rooftop-plans.webp",
    author: "Maya",
    action: "made a Prediction based on a story",
    lead: "The rooftop plan",
    accent: "actually happens.",
    positive: "HAPPENS",
    negative: "WON'T HAPPEN",
    colors: ["#4ade80", "#fb7185"] as [string, string],
  },
  {
    id: "dock",
    className: "is-dock",
    image: "/images/dare-previews/karaoke.png",
    author: "Mira · preview",
    action: "made a Promise based on a post",
    lead: "I will finally book",
    accent: "our Goa tickets.",
    positive: "WILL KEEP",
    negative: "WILL BREAK",
    colors: ["#c4b5fd", "#fb7185"] as [string, string],
  },
] as const;

export default function PlayMediaDirectionsPage() {
  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (["poster", "split", "dock"].includes(target)) {
      document.documentElement.dataset.playDirection = target;
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
    const frame = requestAnimationFrame(() => window.scrollTo(0, 0));
    const timer = window.setTimeout(() => window.scrollTo(0, 0), 100);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      delete document.documentElement.dataset.playDirection;
    };
  }, []);
  return (
    <main className="play-directions-canvas">
      <header className="play-canvas-intro">
        <span>DARE / PLAY / MEDIA-FIRST STUDY</span>
        <h1>Three directions. One exact tug.</h1>
        <p>
          The production stickman component, rope, percentages and actions stay
          fixed. Only the relationship between media, declaration and controls
          changes.
        </p>
      </header>
      {directions.map((direction) => (
        <figure
          className="play-direction-figure"
          data-direction={direction.id}
          key={direction.id}
        >
          <figcaption>
            <span>
              {direction.id === "poster"
                ? "01"
                : direction.id === "split"
                  ? "02"
                  : "03"}
            </span>
            <strong>
              {direction.id === "poster"
                ? "Cinematic poster"
                : direction.id === "split"
                  ? "Hard editorial split"
                  : "Reel side rail"}
            </strong>
            <small>
              {direction.id === "poster"
                ? "Maximum emotion"
                : direction.id === "split"
                  ? "Maximum clarity · recommended"
                  : "Fast voting over video"}
            </small>
          </figcaption>
          <section
            id={direction.id}
            className={`play-direction-screen ${direction.className}`}
            data-direction={direction.id}
          >
            <header className="play-direction-nav">
              <div className="play-direction-toggle">
                <strong>Play</strong>
                <span>Dares</span>
              </div>
              <SlidersHorizontal size={21} strokeWidth={2} />
            </header>

            <article className="play-media-card">
              <img className="play-media-photo" src={direction.image} alt="" />
              <span className="play-media-shade" />
              <header className="play-media-heading">
                <span className="play-avatar-stickman" aria-hidden="true">
                  <span>☺</span>
                  <i />
                </span>
                <span>
                  <strong>{direction.author}</strong>
                  <small>{direction.action}</small>
                </span>
                <b>•••</b>
              </header>
              <div className="play-media-declaration">
                <span aria-hidden="true">“</span>
                <h1>
                  {direction.lead}
                  <em style={{ color: direction.colors[0] }}>
                    {direction.accent}
                  </em>
                </h1>
              </div>
              <div className="play-vote-dock">
                <div className="promise-tug-stage">
                  <PromiseTugFigures
                    voters={[]}
                    votes={{}}
                    reveal={false}
                    active={false}
                    colors={direction.colors}
                  />
                  <div className="promise-tug-rope play-vote-bar">
                    <div style={{ background: direction.colors[0] }} />
                    <div style={{ background: direction.colors[1] }} />
                  </div>
                </div>
                <div className="play-vote-labels">
                  <strong>{direction.positive} 50%</strong>
                  <strong>{direction.negative} 50%</strong>
                </div>
                <div className="play-vote-actions">
                  <button
                    style={{
                      color: direction.colors[0],
                      borderColor: `${direction.colors[0]}66`,
                      background: `${direction.colors[0]}18`,
                    }}
                  >
                    {direction.positive}
                  </button>
                  <button
                    style={{
                      color: direction.colors[1],
                      borderColor: `${direction.colors[1]}66`,
                      background: `${direction.colors[1]}18`,
                    }}
                  >
                    {direction.negative}
                  </button>
                </div>
              </div>
            </article>

            <nav className="play-bottom-nav" aria-hidden="true">
              <Home />
              <Layers3 />
              <span>
                <Plus />
              </span>
              <MessageCircle />
              <Users />
            </nav>
          </section>
        </figure>
      ))}
    </main>
  );
}
