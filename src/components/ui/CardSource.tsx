'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Image, MessageCircle, Play, X } from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { getActiveCircleId } from '@/lib/circleContext';
import { openCardSource, SOURCE_LABELS, sourceTime, type CardSourcePreview, type CardSourceRef } from '@/lib/cardSource';
import { circleChatService } from '@/middleware/services/circle-chat.service';
import { getPreviewCardSource, getPreviewCardSourceRef } from '@/lib/cardSourcePreviews';
import './card-source.css';

export function CardSource({ source, cardId, table, accent, inline = false }: {
  source?: CardSourceRef; cardId: string; table: 'drama_posts' | 'truths'; accent: string; inline?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [preview, setPreview] = useState<CardSourcePreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const demo = Boolean(source && getPreviewCardSourceRef(cardId)?.id === source.id);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    if (!open || !source) return;
    dialog.current?.showModal();
    let alive = true;
    const circle = getActiveCircleId();
    setBusy(true); setPreview(null); setError('');
    if (demo) {
      setPreview(getPreviewCardSource(cardId) ?? null);
      setBusy(false);
      return;
    }
    void (async () => {
      try {
        const { data, error: failure } = await getSupabaseBrowserClient().rpc('get_card_source_preview', { p_table: table, p_id: cardId });
        if (failure) throw failure;
        if (!data) { if (alive) setError('This source is no longer available to you.'); return; }
        const value = data as unknown as CardSourcePreview;
        if (value.imagePath) value.thumbnail = await circleChatService.imageUrl(value.imagePath).catch(() => undefined);
        if (alive && circle === getActiveCircleId()) setPreview(value);
      } catch { if (alive) setError('Couldn’t load the original. Try again.'); }
      finally { if (alive) setBusy(false); }
    })();
    return () => { alive = false; };
  }, [open, cardId, table, source, retry, demo]);
  const close = (navigate = false) => {
    if (closing) return;
    setClosing(true);
    timer.current = setTimeout(() => {
      dialog.current?.close(); setOpen(false); setClosing(false);
      if (navigate && !demo && preview && preview.circleId === getActiveCircleId()) openCardSource(preview);
      else trigger.current?.focus({ preventScroll: true });
    }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  };
  if (!source) return null;
  const Icon = source.kind === 'message' ? MessageCircle : source.kind === 'story' ? Play : Image;
  const expired = preview?.kind === 'story' && (!preview.available || (preview.expiresAt && Date.parse(preview.expiresAt) <= Date.now()));
  return <>
    <button ref={trigger} type="button" className={`card-source-label${inline ? ' card-source-label--inline' : ''}`} data-source-demo={demo || undefined} style={{ color: accent }} aria-label={SOURCE_LABELS[source.kind]} aria-haspopup="dialog" onClick={event => { event.stopPropagation(); setOpen(true); }}>
      {!inline && <Icon size={12} strokeWidth={1.7} />}<span>{inline ? SOURCE_LABELS[source.kind].toLowerCase() : SOURCE_LABELS[source.kind]}</span>
    </button>
    {open && createPortal(<dialog ref={dialog} className={`card-source-dialog${closing ? ' is-closing' : ''}`} style={{ '--source-accent': accent } as CSSProperties}
      aria-labelledby={`source-title-${cardId}`} onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) close(); }}>
      <section className="card-source-popup">
        <header><div><span className="card-source-eyebrow">{demo ? 'PREVIEW EXAMPLE' : 'THE ORIGINAL'}</span><h2 id={`source-title-${cardId}`}>{SOURCE_LABELS[source.kind]}</h2></div><button type="button" aria-label="Close source preview" onClick={() => close()}><X size={20} /></button></header>
        {busy ? <p role="status" className="card-source-status">Finding the original…</p> : error ? <div className="card-source-status"><p role="status">{error}</p><button type="button" onClick={() => setRetry(value => value + 1)}>Try again</button></div> : preview ? <>
          <button type="button" className="card-source-preview" disabled={!preview.available || Boolean(expired)} onClick={() => close(true)} aria-label={expired ? 'Expired story preview' : `Open original ${preview.kind === 'message' ? 'group chat message' : preview.kind}`}>
            {preview.thumbnail ? <img src={preview.thumbnail} alt="Original source preview" onError={event => { event.currentTarget.hidden = true; }} /> : <span className="card-source-text-thumbnail" aria-hidden="true"><Icon size={22} /><span>{preview.body.slice(0, 90) || 'Original moment'}</span></span>}
            <span className="card-source-copy"><strong>{preview.author}</strong><time dateTime={preview.createdAt}>{sourceTime(preview.createdAt)}</time><span>{preview.body || (preview.kind === 'message' ? 'Shared a photo' : 'Shared a moment')}</span></span>
            {!expired && preview.available && <ArrowUpRight size={17} />}
          </button>
          {expired ? <p className="card-source-caption">This story expired—ask your friends about it.</p> : demo ? <p className="card-source-caption">Sample {preview.kind === 'message' ? 'group message' : 'post'} · preview only.</p> : <p className="card-source-caption">Tap to {preview.kind === 'message' ? 'jump to the message' : preview.kind === 'post' ? 'see the original post' : 'open the story'}.</p>}
        </> : null}
      </section>
    </dialog>, document.body)}
  </>;
}
