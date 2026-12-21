"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Images } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Member = { id: string; name: string };
type Photo = { id: string; seq: number; authorId: string; date: string; caption: string; url: string; sample?: boolean };
const demoPhotos: Photo[] = [
  { id: "sample-chai", seq: 5, authorId: "sample-mira", date: "", caption: "One more cup before heading home", url: "/images/moments-previews/late-night-chai.webp", sample: true },
  { id: "sample-food", seq: 4, authorId: "sample-tara", date: "", caption: "The street food walk", url: "/images/moments-previews/street-food-walk.webp", sample: true },
  { id: "sample-game", seq: 3, authorId: "sample-rohan", date: "", caption: "Sunday game night", url: "/images/moments-previews/game-night.webp", sample: true },
  { id: "sample-selfie", seq: 2, authorId: "sample-arjun", date: "", caption: "An ordinary rooftop evening", url: "/images/moments-previews/rooftop-selfie.webp", sample: true },
  { id: "sample-ride", seq: 1, authorId: "sample-mira", date: "", caption: "The ride back", url: "/images/circle-wall/taxi-home.webp", sample: true },
];

export function GroupSharedMedia({ circleId, members, preview }: { circleId: string; members: Member[]; preview: boolean }) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(!preview);
  const [error, setError] = useState("");
  const [all, setAll] = useState(false);
  const [selected, setSelected] = useState<Photo | null>(null);
  useEffect(() => {
    if (preview) return;
    let live = true;
    async function load() {
      try {
        const client = getSupabaseBrowserClient();
        const { data, error: queryError } = await client.from("circle_chat_messages")
          .select("id,seq,author_id,created_at,body,image_path")
          .eq("circle_id", circleId).not("image_path", "is", null)
          .order("seq", { ascending: false }).limit(90);
        if (queryError) throw queryError;
        const rows = (data || []).filter(row => row.image_path);
        const urls = new Map<string, string>();
        for (let i = 0; i < rows.length; i += 50) {
          const { data: signed, error: signError } = await client.storage.from("circle-chat-images").createSignedUrls(rows.slice(i, i + 50).map(row => row.image_path as string), 3600);
          if (signError) throw signError;
          signed?.forEach(item => { if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl); });
        }
        if (live) setPhotos(rows.flatMap(row => {
          const url = urls.get(row.image_path as string);
          return url ? [{ id: row.id, seq: row.seq, authorId: row.author_id, date: row.created_at, caption: row.body || "Shared in the Circle", url }] : [];
        }));
      } catch { if (live) setError("Shared photos could not be loaded."); }
      finally { if (live) setLoading(false); }
    }
    void load();
    return () => { live = false; };
  }, [circleId, preview]);
  const items = preview ? demoPhotos : photos;
  const memberName = (id: string) => members.find(member => member.id === id)?.name || "A Circle member";
  return <section className="identity-media-section" aria-label="Shared media">
    <div className="identity-section-heading"><div><small>FROM THE GROUP CHAT</small><h2>Shared media</h2></div>{items.length > 0 && <button type="button" onClick={() => setAll(true)}>See all <ArrowUpRight size={17}/></button>}</div>
    {preview && <span className="identity-sample-label">SHOWCASE PREVIEW</span>}
    {loading ? <p className="identity-inline-empty">Finding your shared photos…</p> : error ? <p className="identity-inline-empty" role="alert">{error}</p> : items.length ? <div className={`identity-media-strip${items.length >= 4 ? " is-mosaic" : ""}`}>{items.slice(0, 5).map(item => <button key={item.id} onClick={() => setSelected(item)} aria-label={`Open ${item.caption}`}><img src={item.url} alt={item.caption}/></button>)}</div> : <div className="identity-inline-empty"><Images size={23}/><span>Photos shared in your group chat will live here.</span></div>}
    {all && <div className="identity-media-overlay"><div className="identity-media-gallery"><header><button aria-label="Back to group info" onClick={() => setAll(false)}><ArrowLeft size={22}/></button><div><small>FROM YOUR CIRCLE</small><h2>Shared media</h2></div></header><div className="identity-media-gallery-grid">{items.map(item => <button key={item.id} onClick={() => setSelected(item)} aria-label={`Open ${item.caption}`}><img src={item.url} alt={item.caption}/></button>)}</div>{items.length >= 90 && <p>Showing the latest shared photos.</p>}</div></div>}
    {selected && <div className="identity-media-overlay identity-media-detail" onClick={() => setSelected(null)}><div role="dialog" aria-modal="true" aria-label="Shared photo" onClick={event => event.stopPropagation()}><button className="identity-media-close" onClick={() => setSelected(null)} aria-label="Close photo"><ArrowLeft size={21}/></button><img src={selected.url} alt={selected.caption}/><h3>{selected.caption}</h3><p>{selected.sample ? "Showcase preview" : `Shared by ${memberName(selected.authorId)}${selected.date ? " · " + new Date(selected.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : ""}`}</p></div></div>}
  </section>;
}
