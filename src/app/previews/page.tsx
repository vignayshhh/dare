import type { Metadata } from 'next';
import previews from './manifest.json';
import { FullscreenButton } from '@/components/FullscreenButton';

export const metadata: Metadata = { title: 'DARE design previews' };

export default function PreviewsPage() {
  const groups = [...new Set(previews.map((item) => item.group))];
  return (
    <main className="preview-index-page" style={{ minHeight: '100vh', background: '#11131b', color: '#fff', padding: 'clamp(24px, 5vw, 72px)', fontFamily: 'Arial, sans-serif' }}>
      <FullscreenButton />
      <a href="/" style={{ color: '#d6c5ff', textDecoration: 'none' }}>← Back to DARE</a>
      <h1 style={{ fontSize: 'clamp(36px, 6vw, 72px)', margin: '24px 0 8px' }}>Design previews</h1>
      <p style={{ color: '#a9aab5', marginBottom: 48 }}>{previews.length} visual concepts and mockups from this workspace.</p>
      <nav aria-label="Interactive previews" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 48 }}>
        {[
          ['/dare-card-previews', 'DARE cards'],
          ['/events-preview', 'Events'],
          ['/play-card-previews', 'Play cards'],
          ['/play-media-directions', 'Play media'],
          ['/response-preview', 'Responses'],
        ].map(([url, label]) => <a key={url} href={url} style={{ color: '#fff', border: '1px solid #555b6b', borderRadius: 999, padding: '10px 16px', textDecoration: 'none' }}>{label} ↗</a>)}
      </nav>
      {groups.map((group) => (
        <section key={group} style={{ marginBottom: 64 }}>
          <h2 style={{ fontSize: 24, marginBottom: 20 }}>{group}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))', gap: 20 }}>
            {previews.filter((item) => item.group === group).map((item) => (
              <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" style={{ color: '#fff', textDecoration: 'none', border: '1px solid #343743', borderRadius: 14, overflow: 'hidden', background: '#1b1e29' }}>
                {/* Static gallery assets use the original image dimensions and formats. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.title} loading="lazy" style={{ width: '100%', height: 220, objectFit: 'contain', background: '#252936' }} />
                <span style={{ display: 'block', padding: 16, fontSize: 14 }}>{item.title}</span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
