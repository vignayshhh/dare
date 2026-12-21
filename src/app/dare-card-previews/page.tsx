"use client";

import { DareCard } from "@/components/screens/MainScreen";
import { DARE_PREVIEW_POSTS } from "@/components/screens/darePreviewData";
import { FullscreenButton } from "@/components/FullscreenButton";
import "./dare-card-previews.css";

export default function DareCardPreviewsPage() {
  return (
    <main className="dare-card-preview-page">
      <FullscreenButton />
      <header className="dare-card-preview-intro">
        <a href="/previews">← All previews</a>
        <h1>DARE card previews</h1>
        <p>Every sample DARE card. Scroll to see the full deck.</p>
      </header>
      <div className="dare-card-preview-deck">
        {DARE_PREVIEW_POSTS.map((dare) => (
          <section key={dare.id} className="dare-card-preview-item" aria-label={dare.description}>
            <DareCard dare={dare} reelMode isActive onVoteClick={() => {}} />
          </section>
        ))}
      </div>
    </main>
  );
}
