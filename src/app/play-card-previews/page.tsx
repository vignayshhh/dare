"use client";

import {
  MEDIA_FIRST_PLAY_PREVIEWS,
  MediaFirstPlayPreviewCard,
} from "@/components/screens/MediaFirstPlayPreviewCard";
import "./play-card-previews.css";
import { FullscreenButton } from "@/components/FullscreenButton";

export default function PlayCardPreviewsPage() {
  return (
    <main className="play-preview-gallery">
      <FullscreenButton />
      <header>
        <span>PLAY CARD PREVIEWS</span>
        <h1>Media first. Interaction intact.</h1>
        <p>Six preview types using the production tug component, cinematic fade and premium glass controls.</p>
      </header>
      <div className="play-preview-grid">
        {MEDIA_FIRST_PLAY_PREVIEWS.map((config) => (
          <figure key={config.kind}>
            <figcaption>{config.kind}</figcaption>
            <div className="play-preview-frame">
              <MediaFirstPlayPreviewCard config={config} />
            </div>
          </figure>
        ))}
      </div>
    </main>
  );
}
