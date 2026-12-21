import { getActiveCircleId } from './circleContext';

export type CardSourceKind = 'story' | 'post' | 'message';
export type SourceCardKind = 'dare' | 'truth' | 'prediction' | 'rumour' | 'promise' | 'deal' | 'custom';
export interface CardSourceRef { kind: CardSourceKind; id: string; circleId: string }
export interface CardSourceDraft extends CardSourceRef { thumbnail?: string }
export interface CardSourcePreview extends CardSourceRef {
  author: string; body: string; createdAt: string; expiresAt?: string;
  thumbnail?: string; imagePath?: string; available: boolean;
}
export interface CardSourceTarget extends CardSourceRef { requestId: number }

let draft: CardSourceDraft | null = null;
export const setCardSource = (value: CardSourceDraft | null) => { draft = value; };
export const getCardSource = () => draft?.circleId === getActiveCircleId() ? draft : null;
export const SOURCE_LABELS: Record<CardSourceKind, string> = {
  story: 'Based on a story', post: 'Based on a post', message: 'Based on group chat',
};
export function sourceTime(value: string, now = new Date()): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const today = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
  return today ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } as const : {}) });
}
export function openCardSource(source: CardSourceRef) {
  window.dispatchEvent(new CustomEvent('dare:open-card-source', { detail: { ...source, requestId: Date.now() } }));
}

/** Keep a small, static story cover after its full-size media expires. */
export async function captureSourceThumbnail(url: string, type: 'image' | 'video'): Promise<string | undefined> {
  const media = type === 'video' ? document.createElement('video') : new Image();
  media.crossOrigin = 'anonymous';
  if (media instanceof HTMLVideoElement) { media.muted = true; media.preload = 'auto'; }
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error('Preview timed out')), 4000);
      const done = () => { window.clearTimeout(timer); resolve(); };
      media.onerror = () => { window.clearTimeout(timer); reject(new Error('Preview unavailable')); };
      if (media instanceof HTMLVideoElement) media.onloadeddata = done; else media.onload = done;
      media.src = url;
    });
    const width = media instanceof HTMLVideoElement ? media.videoWidth : media.naturalWidth;
    const height = media instanceof HTMLVideoElement ? media.videoHeight : media.naturalHeight;
    if (!width || !height) return undefined;
    const canvas = document.createElement('canvas');
    const scale = Math.min(1, 256 / Math.max(width, height));
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    canvas.getContext('2d')?.drawImage(media, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/jpeg', 0.65);
    return image.length <= 65000 ? image : undefined;
  } catch { return undefined; }
  finally { media.removeAttribute('src'); if (media instanceof HTMLVideoElement) media.load(); }
}
