'use client';

import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from 'react';
import { Reply } from 'lucide-react';
import { circleChatService } from '@/middleware/services/circle-chat.service';

export function CircleChatImage({ path, alt, thumbnail = false }: { path: string; alt: string; thumbnail?: boolean }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void circleChatService.imageUrl(path).then(value => {
        if (active) { setUrl(value); setFailed(false); }
      }).catch(() => { if (active) setFailed(true); });
    };
    refresh();
    const timer = window.setInterval(refresh, 50 * 60 * 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [path, retry]);
  return <div className={thumbnail ? 'circle-reply-thumbnail' : `circle-message-photo${path.startsWith('/images/') ? ' circle-message-photo--preview' : ''}`}>
    {failed ? <button type="button" aria-label="Retry loading photo" onClick={() => setRetry(value => value + 1)}>Photo unavailable · Retry</button>
      : url ? /* Private signed URLs must not be cached by Next's image optimizer. */
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={alt} draggable={false} onError={() => setFailed(true)} />
        : <span role="status">Loading photo…</span>}
  </div>;
}

export function CircleReplyGesture({ children, enabled, onReply, onMove }: {
  children: ReactNode; enabled: boolean; onReply: () => void; onMove: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; startedAt: number; axis: 'pending' | 'x' | 'y'; distance: number } | null>(null);
  const suppressClick = useRef(false);
  const reset = () => {
    gesture.current = null;
    if (root.current) { root.current.style.setProperty('--reply-drag', '0px'); root.current.dataset.pulling = 'false'; root.current.dataset.ready = 'false'; }
  };
  const move = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const dx = event.clientX - current.x, dy = event.clientY - current.y;
    if (Math.hypot(dx, dy) > 9) onMove();
    if (current.axis === 'pending' && Math.hypot(dx, dy) > 10) {
      current.axis = dx > 0 && dx > Math.abs(dy) * 1.35 ? 'x' : 'y';
      if (current.axis === 'x') event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (current.axis !== 'x') return;
    current.distance = Math.max(0, dx);
    event.currentTarget.style.setProperty('--reply-drag', `${Math.min(72, current.distance * .55)}px`);
    event.currentTarget.dataset.pulling = 'true';
    event.currentTarget.dataset.ready = String(current.distance >= 64);
    suppressClick.current = true;
  };
  return <div className="circle-reply-gesture" ref={root}
    onPointerDownCapture={event => {
      if (!enabled || !event.isPrimary || event.button !== 0) return;
      suppressClick.current = false;
      gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, startedAt: event.timeStamp, axis: 'pending', distance: 0 };
    }}
    onPointerMoveCapture={move}
    onPointerUp={event => {
      const current = gesture.current;
      if (!current || current.id !== event.pointerId) return;
      const velocity = current.distance / Math.max(1, event.timeStamp - current.startedAt);
      const reply = current.axis === 'x' && (current.distance >= 64 || (current.distance >= 30 && velocity >= .5));
      reset();
      if (reply) onReply();
    }}
    onPointerCancel={reset} onLostPointerCapture={event => { if (event.target === event.currentTarget) reset(); }}
    onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); suppressClick.current = false; } }}>
    <span className="circle-swipe-reply" aria-hidden="true"><Reply size={19} /></span>
    <div className="circle-swipe-content">{children}</div>
  </div>;
}
