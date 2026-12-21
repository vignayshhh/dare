'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, X } from 'lucide-react';
import { captureSourceThumbnail, type CardSourceDraft, type SourceCardKind } from '@/lib/cardSource';
import './card-source.css';

export type SourceCardInput = { source: CardSourceDraft; mediaUrl?: string; mediaType?: 'image' | 'video'; caption?: string; author?: { id: string; name: string; username: string; avatar: string } };
const kinds: [SourceCardKind, string, string][] = [
  ['dare', 'Dare', '#fb625b'], ['prediction', 'Prediction', '#4ade80'], ['rumour', 'Rumour', '#fb7185'],
  ['truth', 'Truth', '#86efac'], ['promise', 'Promise', '#c4b5fd'],
  ['deal', 'Deal', '#7dd3fc'], ['custom', 'Custom card', '#facc15'],
];
export function SourceCardPicker({ input, onClose, onSelect }: { input: SourceCardInput; onClose: () => void; onSelect: (kind: SourceCardKind, source: CardSourceDraft) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; dialog.current?.showModal(); return () => { active.current = false; }; }, []);
  const choose = async (kind: SourceCardKind) => {
    if (busy) return;
    setBusy(true);
    const thumbnail = input.mediaUrl ? await captureSourceThumbnail(input.mediaUrl, input.mediaType || 'image') : undefined;
    if (active.current) onSelect(kind, { ...input.source, thumbnail });
  };
  return createPortal(<dialog ref={dialog} className="card-source-dialog" aria-labelledby="source-picker-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="card-source-popup"><header><div><span className="card-source-eyebrow" style={{ color: '#b8b8c0' }}>KEEP THE CONTEXT</span><h2 id="source-picker-title">Make a card</h2></div><button aria-label="Close card choices" onClick={onClose}><X size={20} /></button></header>
      <div className="grid grid-cols-2 gap-2">{kinds.map(([kind, name, color]) => <button key={kind} disabled={busy} onClick={() => void choose(kind)} className="flex min-h-14 items-center justify-between rounded-xl bg-white/5 px-3 text-sm font-bold disabled:opacity-50" style={{ color }}>{name}<ArrowUpRight size={15} /></button>)}</div>
      <p role="status" className="card-source-caption">{busy ? 'Saving a little context…' : 'The original stays attached to your card.'}</p>
    </section>
  </dialog>, document.body);
}
