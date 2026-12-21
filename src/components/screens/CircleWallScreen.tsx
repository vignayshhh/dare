"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, ChevronLeft, Ellipsis, ImagePlus, Images, LockKeyhole, Plus, X } from "lucide-react";
import { WallStickman, type WallPose } from "@/components/circles/WallStickman";
import { useCircleWallPhotos } from "@/hooks/useCircleWallPhotos";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import type { Circle } from "@/middleware/services/circles.service";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useCirclesStore } from "@/stores/useCirclesStore";
import "./circle-wall.css";

type WallPrint = {
  id: string;
  url: string;
  title: string;
  name: string;
  avatar?: string;
  createdAt: string;
};

const castPath = "/images/friend-circle-previews";
const sampleDay = "2026-11-14T12:00:00";
const samplePrints: WallPrint[] = [
  { id: "chai", url: "/images/circle-wall/chai-toast.webp", title: "One more chai", name: "Mira", avatar: `${castPath}/mira.webp`, createdAt: sampleDay },
  { id: "rooftop", url: `${castPath}/circle-cover.webp`, title: "Everyone made it to the rooftop", name: "Arjun", avatar: `${castPath}/arjun.webp`, createdAt: sampleDay },
  { id: "chorus", url: "/images/circle-wall/spoon-karaoke.webp", title: "The spoon was our microphone", name: "Rohan", avatar: `${castPath}/rohan.webp`, createdAt: sampleDay },
  { id: "taxi", url: "/images/circle-wall/taxi-home.webp", title: "The ride home", name: "Tara", avatar: `${castPath}/tara.webp`, createdAt: sampleDay },
];
const wallFigures: { color: string; pose: WallPose }[] = [
  { color: "#ed9db9", pose: "sitting" },
  { color: "#e9ce75", pose: "climbing" },
  { color: "#83bcec", pose: "cheering" },
  { color: "#a2d995", pose: "skipping" },
];
const dateFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" });

// Each page holds up to four prints from the same local calendar day.
function collagePages(prints: WallPrint[]) {
  const pages: WallPrint[][] = [];
  for (const print of prints) {
    const page = pages[pages.length - 1];
    if (!page || page.length === 4 || new Date(page[0].createdAt).toDateString() !== new Date(print.createdAt).toDateString()) {
      pages.push([print]);
    } else {
      page.push(print);
    }
  }
  return pages;
}

function WallCollage({ prints, onOpen }: { prints: WallPrint[]; onOpen: (id: string) => void }) {
  const date = dateFormat.format(new Date(prints[0].createdAt));
  return (
    <section className="wall-page" data-count={prints.length} aria-label={`Photos from ${date}`}>
      <time className="wall-date" dateTime={prints[0].createdAt}>{date}</time>
      {prints.map((photo, i) => (
        <div key={photo.id} className="wall-moment" data-slot={i + 1}>
          <button className="wall-print" type="button" onClick={() => onOpen(photo.id)} aria-label={`Open ${photo.title}, by ${photo.name}`}>
            <Image unoptimized width={900} height={650} src={photo.url} alt={photo.title} loading={i < 2 ? "eager" : "lazy"} draggable={false} />
          </button>
          <button className="wall-person" type="button" onClick={() => onOpen(photo.id)} aria-label={`See ${photo.name}’s photo`}>
            <WallStickman name={photo.name} avatar={photo.avatar} {...wallFigures[i]} />
          </button>
        </div>
      ))}
    </section>
  );
}

function WallDialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog ref={ref} className="wall-dialog" aria-label={label}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="wall-sheet">
        <button type="button" className="wall-close" aria-label="Close" onClick={onClose}><X size={20} /></button>
        {children}
      </div>
    </dialog>
  );
}

type WallModal = { type: "photo"; id: string } | { type: "add"; file: File; url: string } | { type: "options" } | { type: "gallery" };

function WallRoom({ circle, userId, viewerName, viewerAvatar, preview, canSwitch, onSwitch, onBack }: {
  circle?: Circle; userId?: string; viewerName: string; viewerAvatar?: string; preview: boolean;
  canSwitch: boolean; onSwitch: () => void; onBack: () => void;
}) {
  const wall = useCircleWallPhotos(preview ? null : circle?.id ?? null, preview ? null : userId ?? null);
  const [localPrints, setLocalPrints] = useState<WallPrint[]>([]);
  const [modal, setModal] = useState<WallModal | null>(null);
  const [problem, setProblem] = useState("");
  const [notice, setNotice] = useState("");
  const localUrls = useRef<string[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const lastAction = useRef<HTMLElement | null>(null);
  const name = preview ? "College Circle" : circle?.name || "Your Circle";
  const prints = preview ? [...localPrints, ...samplePrints] : wall.photos.map(photo => {
    const author = circle?.members.find(member => member.id === photo.authorId);
    const authorName = author?.name || "Circle member";
    return { ...photo, name: authorName, avatar: author?.avatar, title: `Photo from ${authorName}` };
  });
  const selected = modal?.type === "photo" ? prints.find(photo => photo.id === modal.id) : undefined;
  const error = problem || (!preview ? wall.error : "");
  const pendingUrl = modal?.type === "add" ? modal.url : undefined;

  useEffect(() => () => { if (pendingUrl) URL.revokeObjectURL(pendingUrl); }, [pendingUrl]);

  useEffect(() => {
    const urls = localUrls.current;
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function closeModal() {
    if (wall.adding) return;
    setProblem("");
    setModal(null);
    requestAnimationFrame(() => lastAction.current?.focus({ preventScroll: true }));
  }

  function openModal(next: WallModal) {
    if (!modal) lastAction.current = document.activeElement as HTMLElement | null;
    setProblem("");
    setModal(next);
  }

  async function add(file: File) {
    setProblem("");
    try {
      if (preview) {
        const url = URL.createObjectURL(file);
        localUrls.current.push(url);
        setLocalPrints(old => [{
          id: url, url, name: viewerName, avatar: viewerAvatar, title: "Your wall photo", createdAt: new Date().toISOString(),
        }, ...old]);
      } else {
        await wall.addPhoto(file);
      }
      setModal(null);
      setNotice(preview ? "Added to this preview" : "Photo added to your wall");
      scroll.current?.scrollTo({ top: 0 });
      requestAnimationFrame(() => lastAction.current?.focus({ preventScroll: true }));
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : "Couldn’t add your photo. Try again.");
    }
  }

  return (
    <main className="circle-wall-screen" aria-label="Circle Wall">
      <div className="wall-scroll" ref={scroll}>
        <div className="wall-canvas">
          <header className="wall-header">
            <div className="wall-titlebar">
              <button type="button" className="wall-icon" onClick={onBack} aria-label="Back to Event rooms"><ChevronLeft size={27} /></button>
              <h1>Circle Wall</h1>
              <button type="button" className="wall-icon wall-options" aria-label="Wall options" onClick={() => openModal({ type: "options" })}><Ellipsis size={24} /></button>
            </div>
          </header>
          {prints.length ? collagePages(prints).map(page => (
            <WallCollage key={page[0].id} prints={page} onOpen={id => openModal({ type: "photo", id })} />
          )) : (
            <div className="wall-empty">
              <ImagePlus size={38} strokeWidth={1.4} />
              <h2>{wall.loading ? "Loading your wall…" : wall.error ? "Couldn’t load the wall" : "Your first photo goes here"}</h2>
              {!wall.loading && !error && <p>{circle ? `Add a moment for ${name}.` : "Choose a Circle to share photos."}</p>}
            </div>
          )}
          {!modal && error && <div className="wall-alert" role="alert">{error}{!problem && <button type="button" onClick={wall.reload}>Try again</button>}</div>}
          {!preview && wall.hasMore && <button type="button" className="wall-more" onClick={() => void wall.loadMore()} disabled={wall.loadingMore}>{wall.loadingMore ? "Loading…" : "Earlier photos"}</button>}
        </div>
      </div>
      <footer className="wall-dock">
        {notice && <span role="status" className="wall-notice">{notice}</span>}
        <button type="button" className="wall-add" disabled={!preview && (!circle || !userId)} onClick={event => { lastAction.current = event.currentTarget; picker.current?.click(); }}><Plus size={23} strokeWidth={2.7} />Add a photo</button>
        <input ref={picker} hidden type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose a wall photo" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || !file.size || file.size > 10 * 1024 * 1024) {
            setProblem("Choose a JPG, PNG or WebP photo up to 10 MB.");
            scroll.current?.scrollTo({ top: scroll.current.scrollHeight });
            return;
          }
          setProblem("");
          setModal({ type: "add", file, url: URL.createObjectURL(file) });
        }} />
      </footer>
      {modal && <WallDialog label={modal.type === "add" ? "Add a photo" : modal.type === "options" ? "Wall options" : modal.type === "gallery" ? "Wall photos" : "Wall photo"} onClose={closeModal}>
        {modal.type === "options" && <>
          <h2>Circle Wall</h2><p className="wall-sheet-meta"><LockKeyhole size={15} />{name}{preview && " · Preview"}</p>
          <button type="button" className="wall-row" onClick={() => setModal({ type: "gallery" })}><Images size={20} />Browse photos<ArrowRight size={17} /></button>
          {canSwitch && <button type="button" className="wall-row" onClick={onSwitch}><LockKeyhole size={20} /><span>{preview ? `Open ${circle?.name} wall` : "Open preview wall"}</span><ArrowRight size={17} /></button>}
        </>}
        {modal.type === "gallery" && <>
          <h2>Wall photos</h2>
          {prints.length ? <div className="wall-grid">{prints.map(photo => <button type="button" key={photo.id} aria-label={photo.title} onClick={() => setModal({ type: "photo", id: photo.id })}><Image unoptimized width={160} height={160} src={photo.url} alt={photo.title} loading="lazy" /></button>)}</div> : <p>Your Circle’s photos will appear here.</p>}
          {wall.error && <div className="wall-alert" role="alert">{wall.error}<button type="button" onClick={wall.reload}>Try again</button></div>}
          {!preview && wall.hasMore && <button type="button" className="wall-more" disabled={wall.loadingMore} onClick={() => void wall.loadMore()}>Earlier photos</button>}
        </>}
        {selected && <>
          <Image unoptimized width={900} height={650} className="wall-photo-preview" src={selected.url} alt={selected.title} />
          <h2>{selected.title}</h2>
          <p className="wall-sheet-meta">{selected.name} · {dateFormat.format(new Date(selected.createdAt))}</p>
        </>}
        {modal.type === "add" && <>
          <h2>Add a photo</h2>
          <Image unoptimized width={900} height={650} className="wall-photo-preview" src={modal.url} alt="Selected photo" />
          <p>{preview ? "Only visible in this preview until you leave." : `Share with ${name} on this wall and in Circle chat.`}</p>
          {problem && <p role="alert">{problem}</p>}
          <button type="button" className="wall-confirm" disabled={wall.adding} onClick={() => void add(modal.file)}>{wall.adding ? "Adding…" : preview ? "Add to preview" : "Share photo"}</button>
        </>}
      </WallDialog>}
    </main>
  );
}

export function CircleWallScreen({ onBack }: { onBack: () => void }) {
  const showcase = useShowcaseMode();
  const user = useAuthStore(state => state.user);
  const circle = useCirclesStore(state => state.userId === user?.id && state.ready ? state.circles.find(item => item.id === state.activeId) : undefined);
  const [showActual, setShowActual] = useState(false);
  const preview = showcase && !showActual;
  return <WallRoom key={`${user?.id}:${preview ? "preview" : circle?.id}`} circle={circle} userId={user?.id}
    viewerName={user?.displayName || user?.username || "You"} viewerAvatar={user?.avatar || undefined}
    preview={preview} canSwitch={showcase && Boolean(circle)} onSwitch={() => setShowActual(current => !current)} onBack={onBack} />;
}
