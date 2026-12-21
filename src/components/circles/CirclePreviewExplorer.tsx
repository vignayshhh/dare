"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import { StickmanBody } from "./StickmanBody";
import "./circle-preview-explorer.css";

export type CirclePreviewSection = "happening" | "upcoming" | "collections" | "memories";
type PreviewItem = { title: string; image: string; kind: string; caption: string; person: string; avatar: string };
type PreviewFolder = { id: string; title: string; image: string; eyebrow: string; description: string; items: PreviewItem[] };
const root = "/images/friend-circle-previews/";
const faces = { arjun: root + "arjun.webp", rohan: root + "rohan.webp", mira: root + "mira.webp", tara: root + "tara.webp" };
const folders: Record<CirclePreviewSection, PreviewFolder[]> = {
  happening: [
    { id: "game-night", title: "From the feed", eyebrow: "Moments", image: root + "happening-game-night.webp", description: "The little scenes everyone wants to see again.", items: [
      { title: "Last night was a movie", image: root + "happening-game-night.webp", kind: "Moment", caption: "Game night became the story of the week. Mira saved the best bit for the Circle.", person: "Mira", avatar: faces.mira },
      { title: "One more before we go", image: root + "memory-rooftop-v2.webp", kind: "Moment", caption: "The rooftop plan turned into one of those nights nobody wanted to end.", person: "Rohan", avatar: faces.rohan },
    ] },
    { id: "train-prediction", title: "Predictions", eyebrow: "Play together", image: root + "collection-worst-predictions-pair.webp", description: "Pick a side. Let the Circle settle it.", items: [
      { title: "Will Mira make the train?", image: root + "collection-worst-predictions-pair.webp", kind: "Prediction", caption: "Rohan says she has three minutes. The Circle has opinions.", person: "Rohan + Mira", avatar: faces.rohan },
      { title: "Who's actually on time?", image: root + "collection-predictions-v2.webp", kind: "Prediction", caption: "A familiar argument, now with a result everyone can remember.", person: "Tara", avatar: faces.tara },
    ] },
    { id: "midnight-dare", title: "Dares", eyebrow: "Play together", image: root + "collection-dares-pair.webp", description: "A challenge, a witness and proof worth replaying.", items: [
      { title: "One midnight dare", image: root + "collection-dares-pair.webp", kind: "Dare", caption: "Arjun took the challenge. Rohan was there to catch the proof.", person: "Arjun + Rohan", avatar: faces.arjun },
      { title: "The birthday speech", image: root + "upcoming-rooftop.webp", kind: "Dare", caption: "The Circle dared Arjun to make a toast. He made the whole rooftop laugh.", person: "Arjun", avatar: faces.arjun },
    ] },
  ],
  upcoming: [
    { id: "rooftop-event", title: "Circle plans", eyebrow: "Coming up", image: root + "upcoming-rooftop.webp", description: "A plan turns into a night everyone can share.", items: [
      { title: "Rooftop after dark", image: root + "upcoming-rooftop.webp", kind: "Circle event", caption: "Music, chai and the people who always stay for one more story.", person: "Your Circle", avatar: faces.tara },
      { title: "After hours again", image: root + "memory-afterhours-v2.webp", kind: "Circle event", caption: "A small plan with your closest people. The best ones often are.", person: "Mira", avatar: faces.mira },
    ] },
    { id: "train-prediction", title: "Play deadlines", eyebrow: "Coming up", image: root + "collection-predictions-v2.webp", description: "See what needs an answer before the moment passes.", items: [
      { title: "Will Mira make the train?", image: root + "collection-predictions-v2.webp", kind: "Prediction closes", caption: "Everyone picks a side before Mira reaches the platform.", person: "Rohan + Mira", avatar: faces.rohan },
      { title: "The rooftop dare", image: root + "collection-dares-pair.webp", kind: "Dare due", caption: "Arjun's proof is due before the night ends.", person: "Arjun", avatar: faces.arjun },
    ] },
  ],
  collections: [
    { id: "aman-truths", title: "Aman’s top 10 truths", eyebrow: "Curated by Aman", image: root + "collection-aman-truths.webp", description: "The questions that started everything.", items: [
      { title: "Your most chaotic habit?", image: root + "collection-truths-v2.webp", kind: "Truth", caption: "The answer everyone knew was coming, but still wanted to hear.", person: "Aman", avatar: faces.arjun },
      { title: "Who knows you best?", image: root + "collection-aman-truths.webp", kind: "Truth", caption: "One question, ten completely different answers from the Circle.", person: "Mira", avatar: faces.mira },
    ] },
    { id: "worst-predictions", title: "Worst predictions", eyebrow: "From your Circle", image: root + "collection-worst-predictions-pair.webp", description: "Screenshots nobody let us forget.", items: [
      { title: "The train prediction", image: root + "collection-worst-predictions-pair.webp", kind: "Prediction", caption: "Confidence was high. Accuracy was another story.", person: "Rohan + Mira", avatar: faces.rohan },
      { title: "The early night promise", image: root + "collection-predictions-v2.webp", kind: "Prediction", caption: "We all knew how this one would go.", person: "Tara", avatar: faces.tara },
    ] },
    { id: "dares-did", title: "Dares we actually did", eyebrow: "Proof worth keeping", image: root + "collection-dares-pair.webp", description: "The brave, the ridiculous, the recorded.", items: [
      { title: "The midnight challenge", image: root + "collection-dares-pair.webp", kind: "Dare", caption: "A dare that made it out of the chat and into real life.", person: "Arjun + Rohan", avatar: faces.arjun },
      { title: "The birthday speech", image: root + "upcoming-rooftop.webp", kind: "Dare", caption: "Proof that a tiny push from friends can make a great memory.", person: "Arjun", avatar: faces.arjun },
    ] },
  ],
  memories: [
    { id: "rooftop-nights", title: "Rooftop nights", eyebrow: "Saved together", image: root + "memory-rooftop-v2.webp", description: "The photos and moments from the night we stayed up late.", items: [
      { title: "One more before we go", image: root + "memory-rooftop-v2.webp", kind: "Photo", caption: "The whole Circle, a little louder than planned.", person: "Rohan", avatar: faces.rohan },
      { title: "The plan became a memory", image: root + "upcoming-rooftop.webp", kind: "Photo", caption: "It started with a simple invite. This is why we said yes.", person: "Tara", avatar: faces.tara },
    ] },
    { id: "after-hours", title: "After hours", eyebrow: "Saved together", image: root + "memory-afterhours-v2.webp", description: "The unplanned moments that became our favourites.", items: [
      { title: "Chai after everything", image: root + "memory-afterhours-v2.webp", kind: "Photo", caption: "Four friends, one last chai, and no reason to hurry home.", person: "Mira", avatar: faces.mira },
      { title: "Last night was a movie", image: root + "happening-game-night.webp", kind: "Photo", caption: "The photo that made its way into every group chat the next morning.", person: "Tara", avatar: faces.tara },
    ] },
  ],
};
const labels: Record<CirclePreviewSection, string> = { happening: "What’s happening", upcoming: "Coming up", collections: "Collections", memories: "Memories" };

export function CirclePreviewExplorer({ section, initialCardId, onClose }: { section: CirclePreviewSection; initialCardId?: string; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [folderId, setFolderId] = useState<string | null>(initialCardId || null);
  const [itemIndex, setItemIndex] = useState<number | null>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setMounted(true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  useEffect(() => { screenRef.current?.scrollTo(0, 0); }, [folderId, itemIndex]);
  const selectedFolder = folders[section].find((folder) => folder.id === folderId);
  const selectedItem = itemIndex !== null ? selectedFolder?.items[itemIndex] : undefined;
  const back = () => { if (itemIndex !== null) setItemIndex(null); else if (folderId) setFolderId(null); else onClose(); };
  if (!mounted) return null;
  return createPortal(<div ref={screenRef} className="circle-preview" role="dialog" aria-modal="true" aria-label={`${labels[section]} preview`}>
    <header className="circle-preview-header"><button type="button" onClick={back} aria-label="Go back"><ArrowLeft size={23}/></button><div><span>YOUR CIRCLE · PREVIEW</span><h2>{selectedItem?.title || selectedFolder?.title || labels[section]}</h2></div></header>
    {selectedItem && selectedFolder ? <main className="circle-preview-main"><div className="circle-preview-hero circle-preview-hero-detail"><img src={selectedItem.image} alt=""/><span className="circle-preview-shade"/><div className="circle-preview-hero-copy"><small>{selectedItem.kind}</small><h3>{selectedItem.title}</h3></div></div><div className="circle-preview-story"><div className="circle-preview-person"><StickmanBody label="" avatar={selectedItem.avatar} statusId="available" color="#a7edce" compact/><span>{selectedItem.person}</span></div><p>{selectedItem.caption}</p><span className="circle-preview-note">Sample moment · Preview only</span></div><h3 className="circle-preview-subhead">More in {selectedFolder.title}</h3><div className="circle-preview-strip">{selectedFolder.items.map((item,index)=><button type="button" key={item.title} className={index===itemIndex?"active":""} onClick={()=>setItemIndex(index)}><img src={item.image} alt=""/><span>{item.title}</span></button>)}</div></main>
    : selectedFolder ? <main className="circle-preview-main"><div className="circle-preview-hero"><img src={selectedFolder.image} alt=""/><span className="circle-preview-shade"/><div className="circle-preview-hero-copy"><small>{selectedFolder.eyebrow}</small><h3>{selectedFolder.title}</h3></div></div><p className="circle-preview-intro">{selectedFolder.description}</p><div className="circle-preview-section-label"><span>Inside this folder</span><span>{selectedFolder.items.length} moments</span></div><div className="circle-preview-grid">{selectedFolder.items.map((item,index)=><button type="button" key={item.title} className="circle-preview-tile" onClick={()=>setItemIndex(index)}><img src={item.image} alt=""/><span className="circle-preview-shade"/><span className="circle-preview-tile-copy"><small>{item.kind} · {item.person}</small><strong>{item.title}</strong><ChevronRight size={19}/></span></button>)}</div></main>
    : <main className="circle-preview-main"><p className="circle-preview-intro">Explore how your Circle’s {labels[section].toLowerCase()} comes together.</p><div className="circle-preview-section-label"><span>Preview folders</span><span>{folders[section].length} folders</span></div><div className="circle-preview-grid">{folders[section].map((folder)=><button type="button" key={folder.id} className="circle-preview-tile" onClick={()=>setFolderId(folder.id)}><img src={folder.image} alt=""/><span className="circle-preview-shade"/><span className="circle-preview-tile-copy"><small>{folder.eyebrow}</small><strong>{folder.title}</strong><span>{folder.description}</span><ArrowUpRight size={20}/></span></button>)}</div></main>}
  </div>, document.body);
}
