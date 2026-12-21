"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Expand, X } from "lucide-react";

export function TextCardPhoto({ url, alt = "Photo attached to card" }: { url?: string; alt?: string }) {
  const [expanded, setExpanded] = useState(false);
  const [portraitImage, setPortraitImage] = useState<{ url: string; portrait: boolean } | null>(null);
  if (!url) return null;
  const isPortrait = portraitImage?.url === url && portraitImage.portrait;
  return <>
    <button type="button" aria-label="Open card photo" onClick={(event) => { event.stopPropagation(); setExpanded(true); }} className="text-card-photo relative mb-2 block h-[clamp(150px,22dvh,210px)] min-h-[140px] w-full overflow-hidden rounded-[18px] border border-white/10 bg-[#111417] text-left">
      <img src={url} alt={alt} loading="lazy" onLoad={(event) => { const image = event.currentTarget; setPortraitImage({ url, portrait: image.naturalHeight > image.naturalWidth }); }} className={`h-full w-full ${isPortrait ? "object-contain" : "object-cover"}`} />
      <span className="absolute bottom-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-white"><Expand size={16} /></span>
    </button>
    {expanded ? createPortal(<div role="dialog" aria-modal="true" aria-label="Card photo" className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/95 p-4" onClick={(event) => { event.stopPropagation(); setExpanded(false); }}>
      <button type="button" aria-label="Close photo" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white"><X size={22} /></button>
      <img src={url} alt={alt} className="max-h-[88dvh] max-w-full object-contain" />
    </div>, document.body) : null}
  </>;
}
