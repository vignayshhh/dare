"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { uploadOptimizedMedia, validateMediaSelection } from "@/utils/mediaUpload";

export async function uploadCardPhoto(file: File | null, userId: string): Promise<string | undefined> {
  if (!file) return undefined;
  const uploaded = await uploadOptimizedMedia({ source: file, userId, context: "card", mediaKind: "image" });
  if (!uploaded.assetId) throw new Error("Photo upload could not be completed. Please try again.");
  return uploaded.url;
}

export function OptionalCardPhoto({ file, onChange, accent = "#c4b5fd", disabled = false }: {
  file: File | null;
  onChange: (file: File | null) => void;
  accent?: string;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (!file) { setPreview(undefined); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <div className="my-3">
    <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" className="sr-only" aria-label="Choose card photo file" disabled={disabled}
      onChange={async (event) => {
        const next = event.target.files?.[0] ?? null;
        event.target.value = "";
        if (!next) return;
        const result = await validateMediaSelection(next, "card", "image");
        if (!result.valid) { setError(result.error || "Choose a different photo."); return; }
        setError(""); onChange(next);
      }} />
    {file && preview ? <div className="relative overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.04]">
      <img src={preview} alt="Card photo preview" className="h-36 w-full object-cover" />
      <button type="button" onClick={() => onChange(null)} disabled={disabled} aria-label="Remove card photo" className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/80 text-white"><X size={18} /></button>
    </div> : <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()} className="flex min-h-12 w-full items-center gap-3 rounded-[16px] border border-dashed border-white/20 bg-white/[0.035] px-4 text-left text-[14px] font-bold text-white/75 active:scale-[0.99]" style={{ borderColor: `${accent}55` }}><ImagePlus size={20} style={{ color: accent }} />Add a photo <span className="ml-auto text-[11px] font-semibold text-white/40">Optional</span></button>}
    {error ? <p role="alert" className="mt-2 text-xs text-[#fb7185]">{error}</p> : null}
  </div>;
}
