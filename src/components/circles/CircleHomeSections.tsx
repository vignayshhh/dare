"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, ImagePlus, MessageCircle, Plus, SlidersHorizontal, X } from "lucide-react";
import { PreviewActivityCards, PreviewActivityItems, PreviewCompactUpcoming } from "./CircleMediaPreviews";
import { CircleSceneReel } from "./CircleSceneReel";
import { StickmanBody } from "./StickmanBody";
import { CirclePreviewExplorer, type CirclePreviewSection } from "./CirclePreviewExplorer";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import type { CircleEventSummary } from "@/backend/types/circleEvents";
import { circleMemoriesService, type CircleMemoryAlbum, type CircleMemoryItem, type CircleMemoryPost } from "@/middleware/services/circle-memories.service";
import { circleConversationMemoriesService, type ConversationMemory } from "@/middleware/services/circle-conversation-memories.service";
import { CircleConversationMemories } from "./CircleConversationMemories";
import { CircleMemoryHomeRows } from "./CircleMemoryHomeRows";
import { circleTimelineService, type CircleTimelineItem } from "@/middleware/services/circle-timeline.service";
import "./circle-home-sections.css";
import "./circle-home-previews.css";

type Page = "home" | "happening" | "upcoming" | "collections" | "highlights" | "memories" | "album" | "create" | "archive" | "poll";
type ArchiveFilter = "all" | "posts" | "play" | "events";
type ArchiveRow = { id: string; title: string; kind: string; actorId: string; date: string; status: string; mediaUrl: string | null; sourceId: string; sourceType: CircleTimelineItem["type"] | "event" };
type CircleMember = { id: string; name: string; avatarUrl?: string };
type UpcomingItem = { id: string; title: string; kind: string; date: string; sourceId: string; type: "event" | "play" };

const isResolved = (item: CircleTimelineItem) => {
  if (item.type === "post") return false;
  if (item.type === "dare") return ["completed","rejected","expired","cancelled","declined"].includes(item.status);
  if (item.type === "truth") return ["answered","expired","skipped"].includes(item.status);
  return !["open","pending","progress",""].includes(item.status);
};
const isCurrent = (item: CircleTimelineItem) => item.type==="post"
  ? Date.parse(item.createdAt)>Date.now()-7*86400000
  : !isResolved(item) && (!item.milestoneAt || Date.parse(item.milestoneAt)>Date.now());
const isHistorical = (item: CircleTimelineItem) => item.type==="post"
  ? true
  : isResolved(item) || Boolean(item.milestoneAt && Date.parse(item.milestoneAt)<=Date.now());
const archiveStatus=(item:CircleTimelineItem)=>item.type==="deal" ? ["kept","fulfilled","success","won","deal-won"].includes(item.status)?"Fulfilled":["broken","failed","lost","deal-lost"].includes(item.status)?"Failed":titleCase(item.status) : titleCase(item.status);
const titleCase = (value: string) => value.replace(/[_-]/g," ").replace(/\b\w/g,(letter)=>letter.toUpperCase());
const formatWhen = (value: string) => new Date(value).toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
const nameFor = (members: CircleMember[], id: string) => members.find((member)=>member.id===id)?.name || "Circle member";
const memberFor = (members: CircleMember[], id: string | null | undefined) => id ? members.find((member)=>member.id===id) : undefined;
const eventCover = (event: CircleEventSummary) => {
  const cover=event.coverAssetId;
  if(cover && /^(https?:|\/|blob:)/.test(cover))return cover;
  if(cover==="dare-default-event-cover"||cover==="mock-cover-party")return "/images/events/rooftop.jpg";
  if(cover==="mock-cover-live")return "/images/events/after-night.jpg";
  if(cover==="mock-cover-memory"||cover==="mock-cover-showcase")return "/images/events/during-party.jpg";
  return null;
};
const relativeWhen = (value: string) => {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(value)) / 60000));
  if (minutes < 60) return minutes < 2 ? "now" : `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 2880) return "yesterday";
  return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};
const postImage = (post: CircleMemoryPost | null) => post?.mediaUrl || null;

export function CircleHomeSections({ circleId, userId, members, events, eventsLoading, eventsError, isActive, openCollectionsRequest = 0, friendsHighlights, savedHighlightCount, onCreateEvent, onOpenEvent, onOpenPost, onOpenActivity: navigateActivity }: {
  circleId: string | null; userId: string | null; members: CircleMember[]; events: CircleEventSummary[]; eventsLoading: boolean; eventsError: string; isActive: boolean;
  openCollectionsRequest?: number;
  friendsHighlights: React.ReactNode; savedHighlightCount: number; onOpenFriendsHighlights: () => void; onCreateEvent: () => void; onOpenEvent: (id: string) => void; onOpenPost: (id: string) => void;
  onOpenActivity: (item: CircleTimelineItem) => void;
}) {
  const [page,setPage] = useState<Page>("home");
  useEffect(() => { if (openCollectionsRequest > 0) setPage("memories"); }, [openCollectionsRequest]);
  const [previewSection,setPreviewSection] = useState<CirclePreviewSection | null>(null);
  const [previewCardId,setPreviewCardId] = useState<string | undefined>();
  const openPreview = (section: CirclePreviewSection, cardId?: string) => { setPreviewCardId(cardId); setPreviewSection(section); };
  const [previewMode,setPreviewMode] = useState(false);
  const showcaseMode = useShowcaseMode();
  const [timeline,setTimeline] = useState<CircleTimelineItem[]>([]);
  const [timelineMore,setTimelineMore] = useState<CircleTimelineItem[]>([]);
  const [timelineMoreOffset,setTimelineMoreOffset] = useState(20);
  const [timelineHasMore,setTimelineHasMore] = useState(false);
  const [timelineLoadingMore,setTimelineLoadingMore] = useState(false);
  const [archiveTimeline,setArchiveTimeline] = useState<CircleTimelineItem[]>([]);
  const [removedCancellationId,setRemovedCancellationId] = useState<string | null>(null);
  const [archiveOffset,setArchiveOffset] = useState(0);
  const [archiveHasMore,setArchiveHasMore] = useState(false);
  const [archiveLoading,setArchiveLoading] = useState(false);
  const [albums,setAlbums] = useState<CircleMemoryAlbum[]>([]);
  const [albumsOffset,setAlbumsOffset] = useState(30);
  const [albumsHasMore,setAlbumsHasMore] = useState(false);
  const [albumsLoadingMore,setAlbumsLoadingMore] = useState(false);
  const [memoriesAvailable,setMemoriesAvailable] = useState(true);
  const [messageCollectionPreviews,setMessageCollectionPreviews] = useState<ConversationMemory[]>([]);
  const [insideJokePreviews,setInsideJokePreviews] = useState<ConversationMemory[]>([]);
  const [initialMemoryId,setInitialMemoryId] = useState<string | null>(null);
  const [eligiblePosts,setEligiblePosts] = useState<CircleMemoryPost[]>([]);
  const [eligibleOffset,setEligibleOffset] = useState(60);
  const [eligibleHasMore,setEligibleHasMore] = useState(false);
  const [eligibleLoadingMore,setEligibleLoadingMore] = useState(false);
  const [albumItems,setAlbumItems] = useState<CircleMemoryItem[]>([]);
  const [albumItemsOffset,setAlbumItemsOffset] = useState(30);
  const [albumItemsHasMore,setAlbumItemsHasMore] = useState(false);
  const [albumItemsLoading,setAlbumItemsLoading] = useState(false);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [selectedAlbumId,setSelectedAlbumId] = useState<string | null>(null);
  const [selectedPoll,setSelectedPoll] = useState<CircleTimelineItem | null>(null);
  const [selectedPostIds,setSelectedPostIds] = useState<string[]>([]);
  const [title,setTitle] = useState("");
  const [description,setDescription] = useState("");
  const [visibility,setVisibility] = useState<"circle" | "creator">("circle");
  const [contribution,setContribution] = useState<"all" | "creator">("all");
  const [coverPostId,setCoverPostId] = useState<string | null>(null);
  const [saving,setSaving] = useState(false);
  const [editing,setEditing] = useState(false);
  const [archiveFilter,setArchiveFilter] = useState<ArchiveFilter>("all");
  const [playFilter,setPlayFilter] = useState("all");
  const [memberFilter,setMemberFilter] = useState("all");
  const [monthFilter,setMonthFilter] = useState("all");
  const [showFurther,setShowFurther] = useState(false);
  const album = albums.find((item)=>item.id===selectedAlbumId) || null;
  const coverCandidates=selectedPostIds.filter((id)=>eligiblePosts.some((post)=>post.id===id&&post.mediaUrl&&post.mediaType?.toLowerCase()!=="video"));
  const onOpenActivity=(item:CircleTimelineItem)=>{
    if(item.type==="verdict"){setSelectedPoll(item);setPage("poll");}
    else navigateActivity(item);
  };

  const refresh = useCallback(async () => {
    if (!circleId) return;
    setLoading(true); setError("");
    const [activityResult, albumResult] = await Promise.allSettled([
      circleTimelineService.list(circleId,20), circleMemoriesService.list(circleId,30),
    ]);
    if (activityResult.status==="fulfilled") {setTimeline(activityResult.value);setTimelineMore([]);setTimelineMoreOffset(20);setTimelineHasMore(activityResult.value.length>=20);}
    if (albumResult.status==="fulfilled") { setAlbums(albumResult.value); setAlbumsOffset(30); setAlbumsHasMore(albumResult.value.length===30); setMemoriesAvailable(true); }
    else setMemoriesAvailable(false);
    if (activityResult.status==="rejected" || albumResult.status==="rejected") setError("Some Circle moments could not load. Try again.");
    setLoading(false);
  },[circleId]);
  useEffect(()=>{ if (isActive && circleId) void refresh(); },[circleId,isActive,refresh]);
  useEffect(()=>{
    if (!isActive || !circleId) return;
    let alive=true;
    void circleConversationMemoriesService.list(circleId,"inside_joke",null,6).then((items)=>{if(alive)setInsideJokePreviews(items);}).catch(()=>{if(alive)setInsideJokePreviews([]);});
    return()=>{alive=false;};
  },[circleId,isActive,page]);
  useEffect(()=>{
    if (!isActive || !circleId) return;
    let alive=true;
    const candidates=albums.filter((item)=>item.itemCount>0).slice(0,12);
    if (!candidates.length) { setMessageCollectionPreviews([]); return; }
    void Promise.allSettled(candidates.map((item)=>circleConversationMemoriesService.list(circleId,"conversation",item.id,1))).then((results)=>{
      if (!alive) return;
      setMessageCollectionPreviews(results.flatMap((result)=>result.status==="fulfilled"?result.value:[]).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).slice(0,6));
    });
    return()=>{alive=false;};
  },[circleId,isActive,albums]);
  useEffect(()=>{
    if(new URLSearchParams(window.location.search).get("circlePreview")==="1"){
      setPreviewMode(true);
    }
  },[]);
  useEffect(()=>{ setPage("home"); setSelectedAlbumId(null); setInitialMemoryId(null); setMessageCollectionPreviews([]); setInsideJokePreviews([]); setArchiveTimeline([]); setArchiveOffset(0); },[circleId]);
  useEffect(()=>{
    setRemovedCancellationId(null);
    if(!circleId||!userId)return;
    const key=`dare-archive-removed-cancellation:${userId}:${circleId}`;
    const saved=window.localStorage.getItem(key);
    if(saved){setRemovedCancellationId(saved);return;}
    const newest=events.filter((event)=>event.lifecycle==="cancelled")
      .sort((a,b)=>(b.cancelledAt||b.schedule.startsAt||"").localeCompare(a.cancelledAt||a.schedule.startsAt||""))[0];
    if(newest){window.localStorage.setItem(key,newest.id);setRemovedCancellationId(newest.id);}
  },[circleId,userId,events]);
  useEffect(()=>{
    if(page!=="archive"||!circleId)return;
    let alive=true;setArchiveLoading(true);
    void circleTimelineService.list(circleId,50,0).then((items)=>{if(!alive)return;setArchiveTimeline(items);setArchiveOffset(50);setArchiveHasMore(items.length>=50);}).catch(()=>{if(alive)setError("Archive could not load. Try again.");}).finally(()=>{if(alive)setArchiveLoading(false);});
    return()=>{alive=false;};
  },[circleId,page]);
  const loadMoreTimeline=async()=>{
    if(!circleId||timelineLoadingMore||!timelineHasMore)return;
    setTimelineLoadingMore(true);
    try{const next=await circleTimelineService.list(circleId,20,timelineMoreOffset);setTimelineMore((current)=>[...current,...next.filter((item)=>!timeline.some((existing)=>existing.id===item.id)&&!current.some((existing)=>existing.id===item.id))]);setTimelineMoreOffset((offset)=>offset+20);setTimelineHasMore(next.length>=20);}
    catch{setError("More Circle activity could not load. Try again.");}
    finally{setTimelineLoadingMore(false);}
  };
  useEffect(()=>{
    if (!circleId || !["create","album"].includes(page)) return;
    let alive=true;
    setEligiblePosts([]); setEligibleOffset(60); setEligibleHasMore(false);
    void circleMemoriesService.eligiblePosts(circleId,60,0).then((posts)=>{ if(alive) { setEligiblePosts(posts); setEligibleHasMore(posts.length===60); } }).catch(()=>{ if(alive) setError("Posts could not load. Try again."); });
    return ()=>{alive=false;};
  },[circleId,page]);

  const refreshAlbumItems=useCallback(async(albumId:string)=>{
    const items=await circleMemoriesService.getItems(albumId,30,0);
    setAlbumItems(items);setAlbumItemsOffset(30);setAlbumItemsHasMore(items.length===30);
  },[]);
  useEffect(()=>{
    if(page!=="album"||!selectedAlbumId)return;
    let alive=true;setAlbumItemsLoading(true);setAlbumItems([]);
    void circleMemoriesService.getItems(selectedAlbumId,30,0).then((items)=>{if(alive){setAlbumItems(items);setAlbumItemsOffset(30);setAlbumItemsHasMore(items.length===30);}}).catch(()=>{if(alive)setError("Memory moments could not load. Try again.");}).finally(()=>{if(alive)setAlbumItemsLoading(false);});
    return()=>{alive=false;};
  },[page,selectedAlbumId]);
  const loadMoreAlbumItems=async()=>{
    if(!selectedAlbumId||albumItemsLoading||!albumItemsHasMore)return;
    setAlbumItemsLoading(true);
    try{const next=await circleMemoriesService.getItems(selectedAlbumId,30,albumItemsOffset);setAlbumItems((current)=>[...current,...next.filter((item)=>!current.some((existing)=>existing.id===item.id))]);setAlbumItemsOffset((offset)=>offset+30);setAlbumItemsHasMore(next.length===30);}
    catch{setError("More memory moments could not load. Try again.");}
    finally{setAlbumItemsLoading(false);}
  };

  const loadMoreEligible=async()=>{
    if(!circleId||eligibleLoadingMore||!eligibleHasMore)return;
    setEligibleLoadingMore(true);
    try{
      const posts=await circleMemoriesService.eligiblePosts(circleId,60,eligibleOffset);
      setEligiblePosts((current)=>[...current,...posts.filter((post)=>!current.some((existing)=>existing.id===post.id))]);
      setEligibleOffset((current)=>current+60);
      setEligibleHasMore(posts.length===60);
    }catch{setError("More Circle posts could not load. Try again.");}
    finally{setEligibleLoadingMore(false);}
  };

  const now=Date.now();
  const fullTimeline=[...timeline,...timelineMore];
  const recent=useMemo(()=>timeline.filter(isCurrent).slice(0,4),[timeline]);
  const featuredCurrentPost=fullTimeline.find((item)=>item.type==="post"&&item.mediaUrl&&isCurrent(item));
  const liveEvents=events.filter((event)=>event.lifecycle==="live");
  const mediaHighlights=fullTimeline.filter((item)=>item.type==="post"&&item.mediaUrl);
  const upcoming=useMemo(()=>{
    const eventRows=events.filter((event)=>event.schedule.startsAt && event.lifecycle==="scheduled" && Date.parse(event.schedule.startsAt)>=Date.now())
      .map((event)=>({id:`event:${event.id}`,title:event.name,kind:"Event",date:event.schedule.startsAt!,sourceId:event.id,type:"event" as const}));
    const playRows=timeline.filter((item)=>item.milestoneAt && !isResolved(item) && Date.parse(item.milestoneAt)>Date.now())
      .map((item)=>({id:item.id,title:item.title,kind:titleCase(item.type),date:item.milestoneAt!,sourceId:item.sourceId,type:"play" as const}));
    return [...eventRows,...playRows].sort((a,b)=>a.date.localeCompare(b.date));
  },[events,timeline]);
  const nearUpcoming=upcoming.filter((item)=>Date.parse(item.date)<=now+7*86400000);
  const furtherUpcoming=upcoming.filter((item)=>Date.parse(item.date)>now+7*86400000);
  const archiveSource=archiveTimeline.length?archiveTimeline:timeline;
  const archiveRows=useMemo<ArchiveRow[]>(()=>[
    ...archiveSource.filter(isHistorical)
      .map((item)=>({id:item.id,title:item.title,kind:titleCase(item.type),actorId:item.actorId,date:item.resolvedAt || item.createdAt,status:!isResolved(item)&&item.type!=="post"?"unresolved":archiveStatus(item),mediaUrl:item.mediaUrl,sourceId:item.sourceId,sourceType:item.type})),
    ...events.filter((event)=>["completed","cancelled"].includes(event.lifecycle)&&event.id!==removedCancellationId).map((event)=>({id:`event:${event.id}`,title:event.name,kind:"Event",actorId:event.creatorId,date:event.completedAt || event.cancelledAt || event.schedule.startsAt || new Date().toISOString(),status:event.lifecycle,mediaUrl:eventCover(event),sourceId:event.id,sourceType:"event" as const})),
  ].sort((a,b)=>b.date.localeCompare(a.date)),[archiveSource,events,removedCancellationId]);
  const archiveHero=archiveRows.find((item)=>item.mediaUrl) || archiveRows[0];
  const archiveMonths=[...new Set(archiveRows.map((item)=>new Date(item.date).toLocaleDateString(undefined,{month:"long",year:"numeric"})))];
  const archiveVisible=archiveRows.filter((item)=>{
    if (archiveFilter==="posts" && item.sourceType!=="post") return false;
    if (archiveFilter==="events" && item.sourceType!=="event") return false;
    if (archiveFilter==="play" && ["post","event"].includes(item.sourceType)) return false;
    if (archiveFilter==="play" && playFilter!=="all" && item.sourceType!==playFilter) return false;
    if (memberFilter!=="all" && item.actorId!==memberFilter) return false;
    if (monthFilter!=="all" && new Date(item.date).toLocaleDateString(undefined,{month:"long",year:"numeric"})!==monthFilter) return false;
    return true;
  });

  const openCreate=(currentAlbum?: CircleMemoryAlbum)=>{
    setSelectedPostIds(currentAlbum ? albumItems.map((item)=>item.postId) : []); setEditing(Boolean(currentAlbum)); setTitle(currentAlbum?.title || "");
    setDescription(currentAlbum?.description || ""); setVisibility(currentAlbum?.visibility || "circle");
    setContribution(currentAlbum?.contribution || "all"); setCoverPostId(currentAlbum?.coverPostId || null);
    setSelectedAlbumId(currentAlbum?.id || null); setError(""); setPage("create");
  };
  const openInsideJokes=()=>{
    setInitialMemoryId(null); setPage("memories");
    window.setTimeout(()=>document.getElementById("circle-inside-jokes")?.scrollIntoView({behavior:"smooth",block:"start"}),80);
  };
  const save=async()=>{
    if(!circleId || !title.trim() || saving) return;
    setSaving(true); setError("");
    try {
      let id=selectedAlbumId;
      if(editing && id) await circleMemoriesService.update(id,{title,description,visibility,contribution,coverPostId});
      else id=await circleMemoriesService.create({circleId,title,description,visibility,contribution,coverPostId:coverPostId || coverCandidates[0] || null,postIds:selectedPostIds});
      await refresh(); setSelectedAlbumId(id); setPage("album");
    } catch(e) { setError(e instanceof Error ? e.message : "Memory could not be saved."); }
    finally { setSaving(false); }
  };
  const addSelected=async()=>{
    if(!album || !selectedPostIds.length) return;
    setSaving(true); setError("");
    try { await circleMemoriesService.addPosts(album.id,selectedPostIds); await refresh(); await refreshAlbumItems(album.id); setSelectedPostIds([]); }
    catch(e) { setError(e instanceof Error ? e.message : "Moments could not be added."); }
    finally { setSaving(false); }
  };
  const openArchiveRow=(item:ArchiveRow)=>{
    if(item.sourceType==="event") onOpenEvent(item.sourceId);
    else if(item.sourceType==="post") onOpenPost(item.sourceId);
    else { const source=archiveSource.find((entry)=>entry.id===item.id); if(source) onOpenActivity(source); }
  };

  if (previewSection) return <CirclePreviewExplorer section={previewSection} initialCardId={previewCardId} onClose={() => { setPreviewSection(null); setPreviewCardId(undefined); }} />;
  return <div className="circle-v2">
    {page==="home" ? <>
      <button type="button" className="circle-v2-plan" onClick={onCreateEvent}><span className="circle-v2-plan-mark" aria-hidden="true"/><span>Make a plan</span><span className="circle-v2-plan-arrow"><ArrowUpRight size={20}/></span></button>
      <section className="circle-v2-section"><SectionHeading title="What’s happening" onView={()=>showcaseMode?openPreview("happening"):setPage("happening")}/>
        {showcaseMode && previewMode ? <PreviewActivityCards onOpen={(id)=>openPreview("happening",id)}/> : liveEvents.length||recent.length ? <CircleSceneReel label="What’s happening">{recent.filter((item)=>item.type==="post"&&item.mediaUrl).slice(0,1).map((item)=><CinematicActivityCard key={item.id} item={item} members={members} onClick={()=>onOpenPost(item.sourceId)}/>)}{liveEvents.slice(0,1).map((event)=><CinematicEventCard key={event.id} event={event} members={members} onClick={()=>onOpenEvent(event.id)}/>)}{recent.filter((item)=>!(item.type==="post"&&item.mediaUrl)).slice(0,3).map((item)=><CinematicActivityCard key={item.id} item={item} members={members} onClick={()=>item.type==="post"?onOpenPost(item.sourceId):onOpenActivity(item)}/>)}{showcaseMode&&<PreviewActivityItems onOpen={(id)=>openPreview("happening",id)}/>}</CircleSceneReel>
          : showcaseMode ? <PreviewActivityCards onOpen={(id)=>openPreview("happening",id)}/> : <div className="circle-v2-compact-empty">Nothing live in your Circle yet.</div>}
      </section>
      <section className="circle-v2-section circle-v2-coming-up-section"><SectionHeading title="Coming up" onView={()=>showcaseMode?openPreview("upcoming"):setPage("upcoming")} figures={showcaseMode?"upcoming":undefined} figurePosition="before" animated={isActive}/>
        {showcaseMode && previewMode ? <PreviewCompactUpcoming onOpen={(id)=>openPreview("upcoming",id)}/> : nearUpcoming.length ? <div className="circle-v2-compact-upcoming-grid">{nearUpcoming.slice(0,2).map((item)=><CinematicUpcomingCard key={item.id} item={item} event={events.find((event)=>event.id===item.sourceId)} activity={timeline.find((entry)=>entry.id===item.id)} members={members} onClick={()=>item.type==="event"?onOpenEvent(item.sourceId):timeline.find((entry)=>entry.id===item.id)&&onOpenActivity(timeline.find((entry)=>entry.id===item.id)!)} />)}</div>
          : showcaseMode ? <PreviewCompactUpcoming onOpen={(id)=>openPreview("upcoming",id)}/> : <div className="circle-v2-compact-empty">Nothing coming up yet.</div>}
      </section>
      {showcaseMode&&<section className="circle-v2-section circle-v2-collections-section"><SectionHeading title="Collections" onView={()=>openPreview("collections")} viewLabel="See all" figures="pair" animated={isActive}/><PreviewCollectionCards onOpen={(id)=>openPreview("collections",id)}/></section>}
      <section className="circle-v2-section"><SectionHeading title="Memories" onView={()=>setPage("memories")} figures={showcaseMode?"single":undefined} figurePosition="before" animated={isActive}/>
        {showcaseMode && (previewMode || !albums.length) ? <PreviewMemoryCards onOpen={(id)=>openPreview("memories",id)}/> : albums.length ? <CircleSceneReel label="Circle memories" className="circle-v2-medium-reel">{albums.slice(0,6).map((item)=><AlbumCard key={item.id} album={item} members={members} onClick={()=>{setSelectedAlbumId(item.id);setPage("album");}}/>)}</CircleSceneReel> : <div className="circle-v2-compact-empty">No collections yet. Open Memories for conversations and Inside Jokes.</div>}
      </section>
      <CircleMemoryHomeRows albums={albums} conversations={messageCollectionPreviews} jokes={insideJokePreviews} members={members} showSamples={showcaseMode} onViewCollections={()=>{setInitialMemoryId(null);setPage("memories");}} onViewJokes={openInsideJokes} onOpenCollection={(memory)=>{if(!memory.albumId)return;setSelectedAlbumId(memory.albumId);setInitialMemoryId(memory.id);setPage("album");}} onOpenJoke={(memory)=>{setInitialMemoryId(memory.id);setPage("memories");}} />
      {(showcaseMode||archiveHero)&&<section className="circle-v2-section circle-v2-archive-section"><ArchiveHomeCard item={archiveHero} activity={archiveSource.find((entry)=>entry.id===archiveHero?.id)} members={members} preview={showcaseMode&&(previewMode||!archiveHero)} onClick={()=>setPage("archive")}/></section>}
      {!previewMode&&loading && <p className="circle-v2-note">Loading your Circle…</p>}{!previewMode&&error && <p className="circle-v2-error" role="alert">{error} <button type="button" onClick={()=>void refresh()}>Retry</button></p>}
    </> : <div className="circle-v2-page" role="region" aria-label={page}>
      <header className="circle-v2-page-header"><button type="button" aria-label="Back to Circle" onClick={()=>setPage(page==="poll"?"archive":page==="album"?"memories":page==="create"&&selectedAlbumId?"album":"home")}><ArrowLeft size={22}/></button><div><span className="circle-v2-eyebrow">{page==="album"?"Saved together":"Your Circle"}</span><h2>{page==="happening"?"What’s happening":page==="upcoming"?"Coming up":page==="collections"?"Collections":page==="highlights"?"Friends’ highlights":page==="memories"?"Memories":page==="album"?album?.title || "Memory":page==="create"?editing?"Edit memory":"Create memory":page==="poll"?"Closed verdict":"Circle archive"}</h2></div>{page==="memories"&&memoriesAvailable&&<button type="button" className="circle-v2-header-add" onClick={()=>openCreate()} aria-label="Create memory"><Plus size={20}/></button>}</header>
      {page==="collections"&&<div className="circle-v2-page-body"><p className="circle-v2-subtitle">A first look at Play card lists your friends could curate. Collections are coming soon.</p><div className="circle-v2-collection-page-grid">{PREVIEW_COLLECTIONS.map((collection)=><PreviewCollectionCard key={collection.title} {...collection}/>)}</div></div>}
      {page==="poll"&&selectedPoll&&<div className="circle-v2-page-body"><span className="circle-v2-eyebrow">{nameFor(members,selectedPoll.actorId)} · {formatWhen(selectedPoll.createdAt)}</span><h3 className="circle-v2-poll-question">{selectedPoll.title}</h3>{selectedPoll.mediaUrl&&(selectedPoll.mediaType?.toLowerCase()==="video"?<video className="circle-v2-poll-media" src={selectedPoll.mediaUrl} controls playsInline/>:<img className="circle-v2-poll-media" src={selectedPoll.mediaUrl} alt="Original verdict media"/>)}<p className="circle-v2-subtitle">Closed · {selectedPoll.poll?.total || 0} votes</p>{selectedPoll.poll&&<div className="circle-v2-poll-results"><div><strong>{selectedPoll.poll.choiceOne}</strong><span>{selectedPoll.poll.total?Math.round(selectedPoll.poll.votesOne/selectedPoll.poll.total*100):0}%</span></div><div><strong>{selectedPoll.poll.choiceTwo}</strong><span>{selectedPoll.poll.total?Math.round(selectedPoll.poll.votesTwo/selectedPoll.poll.total*100):0}%</span></div></div>}</div>}
      {page==="highlights"&&<div className="circle-v2-page-body">{savedHighlightCount>0&&<div className="circle-v2-saved-highlights"><h3>Saved highlights</h3>{friendsHighlights}</div>}{mediaHighlights.length?<><h3>Recent Circle photos</h3><div className="circle-v2-media-library">{mediaHighlights.map((item)=><MediaHighlightCard key={item.id} item={item} name={nameFor(members,item.actorId)} onClick={()=>onOpenPost(item.sourceId)}/>)}</div>{timelineHasMore&&<button type="button" className="circle-v2-load-more" disabled={timelineLoadingMore} onClick={()=>void loadMoreTimeline()}>{timelineLoadingMore?"Loading…":"See more photos"}</button>}</>:savedHighlightCount===0?<div className="circle-v2-compact-empty">Share a photo with your Circle to start the highlights.</div>:null}</div>}
      {page==="happening"&&<div className="circle-v2-page-body circle-v2-cinema-page"><p className="circle-v2-subtitle">The moments and moves your people just made.</p>{liveEvents.length||fullTimeline.some(isCurrent) ? <div className="circle-v2-cinema-stack">{featuredCurrentPost&&<CinematicActivityCard item={featuredCurrentPost} members={members} onClick={()=>onOpenPost(featuredCurrentPost.sourceId)}/>} {liveEvents.map((event)=><CinematicEventCard key={event.id} event={event} members={members} onClick={()=>onOpenEvent(event.id)}/>)}{fullTimeline.filter((item)=>isCurrent(item)&&item.id!==featuredCurrentPost?.id).map((item)=><CinematicActivityCard key={item.id} item={item} members={members} onClick={()=>item.type==="post"?onOpenPost(item.sourceId):onOpenActivity(item)}/>)}</div> : <div className="circle-v2-compact-empty">Nothing live in your Circle yet.</div>}{timelineHasMore&&<button type="button" className="circle-v2-load-more" disabled={timelineLoadingMore} onClick={()=>void loadMoreTimeline()}>{timelineLoadingMore?"Loading…":"See more activity"}</button>}</div>}
      {page==="upcoming"&&<div className="circle-v2-page-body circle-v2-cinema-page"><p className="circle-v2-subtitle">Plans first. Deadlines when they matter.</p><div className="circle-v2-tabs"><button className={!showFurther?"active":""} onClick={()=>setShowFurther(false)}>Next 7 days</button><button className={showFurther?"active":""} onClick={()=>setShowFurther(true)}>Further ahead</button></div>{(showFurther?furtherUpcoming:nearUpcoming).length ? <div className="circle-v2-upcoming-days">{(showFurther?furtherUpcoming:nearUpcoming).map((item)=><div key={item.id}><span className="circle-v2-cinema-day">{new Date(item.date).toLocaleDateString(undefined,{weekday:"long",month:"short",day:"numeric"})}</span><CinematicUpcomingCard item={item} event={events.find((event)=>event.id===item.sourceId)} activity={timeline.find((entry)=>entry.id===item.id)} members={members} onClick={()=>item.type==="event"?onOpenEvent(item.sourceId):timeline.find((entry)=>entry.id===item.id)&&onOpenActivity(timeline.find((entry)=>entry.id===item.id)!)} /></div>)}</div> : <div className="circle-v2-memory-empty"><strong>Nothing planned yet.</strong><span>Give your Circle something to look forward to.</span><button type="button" onClick={onCreateEvent}>Make a plan</button></div>}</div>}
      {page==="memories"&&<div className="circle-v2-page-body" id="circle-memory-collections"><nav className="circle-memory-tabs" aria-label="Memories sections"><button type="button" onClick={()=>document.getElementById("circle-memory-collections")?.scrollIntoView({behavior:"smooth"})}>Collections</button><button type="button" onClick={()=>document.getElementById("circle-inside-jokes")?.scrollIntoView({behavior:"smooth"})}>Inside Jokes</button></nav>{!memoriesAvailable?<div className="circle-v2-compact-empty">Memories are being set up. Try again in a moment.</div>:albums.length?<div className="circle-v2-album-grid">{albums.map((item)=><AlbumCard key={item.id} album={item} members={members} onClick={()=>{setSelectedAlbumId(item.id);setPage("album");}}/>)}</div>:<div className="circle-v2-memory-empty"><ImagePlus size={27}/><strong>Collections keep the story together.</strong><span>Save conversations from chat, then add photos, posts and moments.</span><button type="button" onClick={()=>openCreate()}>Create a collection</button></div>}{albumsHasMore&&<button type="button" className="circle-v2-load-more" disabled={albumsLoadingMore} onClick={async()=>{if(!circleId)return;setAlbumsLoadingMore(true);try{const next=await circleMemoriesService.list(circleId,30,albumsOffset);setAlbums((current)=>[...current,...next.filter((item)=>!current.some((existing)=>existing.id===item.id))]);setAlbumsOffset((offset)=>offset+30);setAlbumsHasMore(next.length===30);}catch{setError("Could not load more memories.");}finally{setAlbumsLoadingMore(false);}}}>{albumsLoadingMore?"Loading…":"See more memories"}</button>}</div>}
      {page==="memories"&&circleId&&<div className="circle-v2-page-body" id="circle-inside-jokes"><CircleConversationMemories circleId={circleId} members={members} userId={userId} onOpenPost={onOpenPost} onChanged={()=>void refresh()} initialMemoryId={initialMemoryId} onMemoryClosed={()=>setInitialMemoryId(null)}/></div>}
      {page==="album"&&album&&<div className="circle-v2-album-detail"><div className="circle-v2-album-cover">{album.coverUrl?<img src={album.coverUrl} alt=""/>:<div className="circle-v2-album-cover-art" aria-hidden="true"><MessageCircle size={76}/><span>OUR STORY</span></div>}<div><h3>{album.title}</h3><span>{album.itemCount} {album.itemCount===1?"moment":"moments"} · by {nameFor(members,album.creatorId)}</span></div></div><div className="circle-v2-page-body">{album.description&&<p className="circle-v2-description">{album.description}</p>}<p className="circle-v2-subtitle">{album.contribution==="all"?"Everyone in the Circle can add moments":"Only the creator can add moments"}</p><p className="circle-v2-subtitle">Contributors shown: {[...new Set([album.creatorId,...albumItems.map((item)=>item.addedBy)])].map((id)=>nameFor(members,id)).join(", ")}</p><div className="circle-v2-album-actions">{(album.contribution==="all"||album.creatorId===userId)&&<button type="button" onClick={()=>{document.getElementById("circle-v2-album-chooser")?.scrollIntoView({behavior:"smooth",block:"start"}); window.setTimeout(()=>document.querySelector<HTMLElement>(".circle-v2-album-detail .circle-v2-post-choice")?.focus({preventScroll:true}),350);}}><Plus size={16}/> Select moments below</button>}{album.creatorId===userId&&<button type="button" onClick={()=>openCreate(album)}>Edit memory</button>}</div>{selectedPostIds.length>0&&<button type="button" className="circle-v2-save" onClick={()=>void addSelected()} disabled={saving}>Add {selectedPostIds.length} to memory</button>}{circleId&&<CircleConversationMemories circleId={circleId} albumId={album.id} albumTitle={album.title} members={members} userId={userId} onOpenPost={onOpenPost} onChanged={()=>void refresh()} initialMemoryId={initialMemoryId} onMemoryClosed={()=>setInitialMemoryId(null)}/>}<div className="circle-v2-post-grid">{albumItems.map((item)=><div className="circle-v2-post-tile" key={item.id}><button type="button" onClick={()=>item.post&&onOpenPost(item.post.id)}>{postImage(item.post)?(item.post?.mediaType?.toLowerCase()==="video"?<video src={postImage(item.post)!} muted playsInline preload="metadata"/>:<img src={postImage(item.post)!} alt=""/>):<span>{item.post?.caption || "Post unavailable"}</span>}</button>{(album.creatorId===userId||item.addedBy===userId)&&<button type="button" className="circle-v2-remove" aria-label="Remove from memory" onClick={async()=>{try{await circleMemoriesService.removeItem(item.id);await refresh(); await refreshAlbumItems(album.id);}catch{setError("Could not remove moment.");}}}><X size={14}/></button>}</div>)}</div>{albumItemsLoading&&albumItems.length===0&&<p className="circle-v2-subtitle">Loading moments…</p>}{albumItemsHasMore&&<button type="button" className="circle-v2-load-more" disabled={albumItemsLoading} onClick={()=>void loadMoreAlbumItems()}>{albumItemsLoading?"Loading…":"See more moments"}</button>}{(album.contribution==="all"||album.creatorId===userId)&&<><h3 id="circle-v2-album-chooser" className="circle-v2-chooser-title">Add from your Circle</h3><PostChooser posts={eligiblePosts.filter((post)=>!albumItems.some((item)=>item.postId===post.id))} selected={selectedPostIds} onToggle={(id)=>setSelectedPostIds((current)=>current.includes(id)?current.filter((value)=>value!==id):[...current,id])}/>{eligibleHasMore&&<button type="button" className="circle-v2-load-more" disabled={eligibleLoadingMore} onClick={()=>void loadMoreEligible()}>{eligibleLoadingMore?"Loading…":"Load more Circle posts"}</button>}</>}{album.creatorId===userId&&<button type="button" className="circle-v2-delete" onClick={async()=>{if(!window.confirm("Delete this memory? Original posts will stay in the feed."))return;try{await circleMemoriesService.delete(album.id);await refresh();setPage("memories");}catch{setError("Could not delete memory.");}}}>Delete memory</button>}</div></div>}
      {page==="create"&&<div className="circle-v2-page-body circle-v2-form"><label>Memory name<input maxLength={100} value={title} onChange={(event)=>setTitle(event.target.value)} placeholder="The rooftop night"/></label><label>About this memory <span>Optional</span><textarea maxLength={500} value={description} onChange={(event)=>setDescription(event.target.value)} placeholder="The story behind these moments"/></label><label>Who can see this?<select value={visibility} onChange={(event)=>setVisibility(event.target.value as typeof visibility)}><option value="circle">Everyone in this Circle</option><option value="creator">Only me</option></select></label><label>Who can add moments?<select value={contribution} onChange={(event)=>setContribution(event.target.value as typeof contribution)}><option value="all">Everyone in this Circle</option><option value="creator">Only me</option></select></label>{!editing&&<><h3>Add moments <span>{selectedPostIds.length} selected</span></h3><PostChooser posts={eligiblePosts} selected={selectedPostIds} onToggle={(id)=>{setSelectedPostIds((current)=>current.includes(id)?current.filter((value)=>value!==id):[...current,id]);if(!coverPostId)setCoverPostId(id);}}/>{eligibleHasMore&&<button type="button" className="circle-v2-load-more" disabled={eligibleLoadingMore} onClick={()=>void loadMoreEligible()}>{eligibleLoadingMore?"Loading…":"Load more Circle posts"}</button>}</>}{coverCandidates.length>0&&<label>Cover photo<select value={coverPostId||""} onChange={(event)=>setCoverPostId(event.target.value||null)}><option value="">First selected photo</option>{coverCandidates.map((id)=><option key={id} value={id}>{eligiblePosts.find((post)=>post.id===id)?.caption.slice(0,45)||"Circle moment"}</option>)}</select></label>}<button type="button" className="circle-v2-save" disabled={!title.trim()||saving} onClick={()=>void save()}>{saving?"Saving…":editing?"Save changes":"Create memory"}</button>{error&&<p role="alert" className="circle-v2-error">{error}</p>}</div>}
      {page==="archive"&&<div className="circle-v2-page-body"><p className="circle-v2-subtitle">A history of your Circle’s posts, Play and events.</p><div className="circle-v2-tabs">{(["all","posts","play","events"] as ArchiveFilter[]).map((value)=><button key={value} type="button" className={archiveFilter===value?"active":""} onClick={()=>{setArchiveFilter(value);setPlayFilter("all");}}>{value==="posts"?"Posts & media":titleCase(value)}</button>)}</div>{archiveFilter==="play"&&<div className="circle-v2-tabs circle-v2-subtabs">{["all","dare","truth","prediction","promise","deal","verdict","rumour"].map((value)=><button type="button" key={value} className={playFilter===value?"active":""} onClick={()=>setPlayFilter(value)}>{titleCase(value)}</button>)}</div>}<div className="circle-v2-filter-row"><SlidersHorizontal size={15}/><select aria-label="Filter by member" value={memberFilter} onChange={(event)=>setMemberFilter(event.target.value)}><option value="all">All friends</option>{members.map((member)=><option key={member.id} value={member.id}>{member.name}</option>)}</select><select aria-label="Filter by month" value={monthFilter} onChange={(event)=>setMonthFilter(event.target.value)}><option value="all">All dates</option>{archiveMonths.map((month)=><option key={month} value={month}>{month}</option>)}</select></div>{archiveVisible.length?archiveMonths.map((month)=>{const rows=archiveVisible.filter((item)=>new Date(item.date).toLocaleDateString(undefined,{month:"long",year:"numeric"})===month);return rows.length?<section key={month}><h3 className="circle-v2-month">{month}</h3>{rows.map((item)=><ArchiveMediaCard key={item.id} item={item} activity={archiveSource.find((entry)=>entry.id===item.id)} members={members} onClick={()=>openArchiveRow(item)}/>)}</section>:null;}):<div className="circle-v2-memory-empty"><strong>Your Circle’s story starts here.</strong><span>Posts, activities and events will appear in your Archive as they happen.</span></div>}{archiveHasMore&&<button type="button" className="circle-v2-load-more" disabled={archiveLoading} onClick={async()=>{if(!circleId)return;setArchiveLoading(true);try{const next=await circleTimelineService.list(circleId,50,archiveOffset);setArchiveTimeline((current)=>[...current,...next.filter((item)=>!current.some((existing)=>existing.id===item.id))]);setArchiveOffset((offset)=>offset+50);setArchiveHasMore(next.length>=50);}catch{setError("Could not load more history.");}finally{setArchiveLoading(false);}}}>{archiveLoading?"Loading…":"Load more history"}</button>}</div>}
    </div>}
  </div>;
}

function CinematicVisual({ mediaUrl, mediaType, actor, target, kind }: { mediaUrl?: string | null; mediaType?: string | null; actor?: CircleMember; target?: CircleMember; kind: string }) {
  const [mediaFailed,setMediaFailed]=useState(false);
  useEffect(()=>setMediaFailed(false),[mediaUrl]);
  if (mediaUrl&&!mediaFailed) return <span className="circle-v2-cinema-visual">{mediaType?.toLowerCase().startsWith("video")?<video src={mediaUrl} muted playsInline preload="metadata" onError={()=>setMediaFailed(true)}/>:<img src={mediaUrl} alt="" onError={()=>setMediaFailed(true)}/>}</span>;
  const people=[actor,target].filter((person):person is CircleMember=>Boolean(person?.avatarUrl)).filter((person,index,array)=>array.findIndex((candidate)=>candidate.id===person.id)===index);
  return <span className={`circle-v2-cinema-visual circle-v2-cinema-portraits circle-v2-cinema-${kind} ${people.length>1?"is-duo":people.length===1?"is-solo":"is-empty"}`}>
    {people.map((person)=><span className="circle-v2-cinema-portrait" key={person.id}><span className="circle-v2-cinema-portrait-fallback">{person.name.slice(0,1)}</span><img src={person.avatarUrl} alt="" onError={(event)=>{event.currentTarget.style.visibility="hidden";}}/></span>)}
    {people.length===0&&<span className="circle-v2-cinema-glyph" aria-hidden="true">{kind==="event"?"✳":kind==="post"?"▧":"✦"}</span>}
  </span>;
}

function CinematicPeople({ actor, target }: { actor?: CircleMember; target?: CircleMember }) {
  if(!actor)return null;
  return <span className="circle-v2-cinema-people">{actor.avatarUrl&&<img src={actor.avatarUrl} alt="" onError={(event)=>{event.currentTarget.style.display="none";}}/>}{target&&target.id!==actor.id&&target.avatarUrl&&<><span className="circle-v2-cinema-people-join">↔</span><img src={target.avatarUrl} alt="" onError={(event)=>{event.currentTarget.style.display="none";}}/></>}<span>{actor.name}{target&&target.id!==actor.id?` + ${target.name}`:""}</span></span>;
}

function CinematicActivityCard({ item, members, onClick }: { item:CircleTimelineItem; members:CircleMember[]; onClick:()=>void }) {
  const actor=memberFor(members,item.actorId), target=memberFor(members,item.targetId);
  return <button type="button" className={`circle-v2-cinema-card circle-v2-cinema-activity circle-v2-cinema-${item.type}`} onClick={onClick} aria-label={`${titleCase(item.type)} by ${actor?.name||"Circle member"}: ${item.title}`}>
    <CinematicVisual mediaUrl={item.mediaUrl} mediaType={item.mediaType} actor={actor} target={target} kind={item.type}/><span className="circle-v2-cinema-shade"/>
    <span className="circle-v2-cinema-top"><span className="circle-v2-cinema-kind">{item.type==="post"?"From the feed":`${titleCase(item.type)} · ${item.status}`}</span><time>{relativeWhen(item.createdAt)}</time></span>
    <span className="circle-v2-cinema-bottom"><CinematicPeople actor={actor} target={target}/><strong>{item.title}</strong></span>
  </button>;
}

function CinematicEventCard({event,members,onClick}:{event:CircleEventSummary;members:CircleMember[];onClick:()=>void}){
  const actor=memberFor(members,event.creatorId);
  return <button type="button" className="circle-v2-cinema-card circle-v2-cinema-activity circle-v2-cinema-event" onClick={onClick} aria-label={`Live Circle event: ${event.name}`}>
    <CinematicVisual mediaUrl={eventCover(event)} actor={actor} kind="event"/><span className="circle-v2-cinema-shade"/>
    <span className="circle-v2-cinema-top"><span className="circle-v2-cinema-kind">Live · Circle event</span><span>now</span></span>
    <span className="circle-v2-cinema-bottom"><CinematicPeople actor={actor}/><strong>{event.name}</strong><small>Open plan ↗</small></span>
  </button>;
}

function CinematicUpcomingCard({item,event,activity,members,onClick}:{item:UpcomingItem;event?:CircleEventSummary;activity?:CircleTimelineItem;members:CircleMember[];onClick:()=>void}){
  const actor=memberFor(members,event?.creatorId||activity?.actorId),target=memberFor(members,activity?.targetId);
  const scheduled=new Date(item.date);
  return <button type="button" className={`circle-v2-cinema-card circle-v2-cinema-upcoming circle-v2-cinema-${event?"event":activity?.type||"play"}`} onClick={onClick} aria-label={`${event?"Event":item.kind} on ${scheduled.toLocaleDateString()}: ${item.title}`}>
    <CinematicVisual mediaUrl={event?eventCover(event):activity?.mediaUrl} mediaType={activity?.mediaType} actor={actor} target={target} kind={event?"event":activity?.type||"play"}/><span className="circle-v2-cinema-shade"/>
    <span className="circle-v2-cinema-date"><small>{scheduled.toLocaleDateString(undefined,{month:"short"})}</small><strong>{scheduled.getDate()}</strong></span>
    <span className="circle-v2-cinema-bottom"><span className="circle-v2-cinema-kind">{event?(event.eventType==="birthday"?"Birthday plan":"Circle event"):`${item.kind} deadline`}</span><strong>{item.title}</strong>{!event&&<CinematicPeople actor={actor} target={target}/>}</span>
  </button>;
}

function ArchiveHomeCard({item,activity,members,preview,onClick}:{item?:ArchiveRow;activity?:CircleTimelineItem;members:CircleMember[];preview:boolean;onClick:()=>void}){
  const actor=memberFor(members,item?.actorId),target=memberFor(members,activity?.targetId);
  return <button type="button" className="circle-v2-archive-hero" onClick={onClick} aria-label="Open Circle archive">
    <CinematicVisual mediaUrl={preview?"/images/friend-circle-previews/circle-archive.webp":item?.mediaUrl} mediaType={preview?"image":activity?.mediaType} actor={actor} target={target} kind={item?.sourceType||"event"}/>
    <span className="circle-v2-archive-hero-shade"/>
    <span className="circle-v2-archive-hero-top">CIRCLE ARCHIVE <ArrowUpRight size={20}/></span>
    <span className="circle-v2-archive-hero-bottom"><strong>Your Circle, over time.</strong></span>
  </button>;
}

function ArchiveMediaCard({item,activity,members,onClick}:{item:ArchiveRow;activity?:CircleTimelineItem;members:CircleMember[];onClick:()=>void}){
  const actor=memberFor(members,item.actorId),target=memberFor(members,activity?.targetId);
  const label=item.sourceType==="post"?"From the feed":item.sourceType==="event"?`Circle event · ${titleCase(item.status)}`:`${item.kind} · ${titleCase(item.status)}`;
  return <button type="button" className={`circle-v2-archive-media circle-v2-cinema-${item.sourceType}`} onClick={onClick} aria-label={`Open ${item.kind}: ${item.title}`}>
    <CinematicVisual mediaUrl={item.mediaUrl} mediaType={activity?.mediaType} actor={actor} target={target} kind={item.sourceType}/>
    <span className="circle-v2-archive-hero-shade"/>
    <span className="circle-v2-archive-media-top"><span>{label}</span><span>{formatWhen(item.date)}</span></span>
    <span className="circle-v2-archive-hero-bottom"><strong>{item.title}</strong><small>{nameFor(members,item.actorId)} · Open original <ArrowUpRight size={14}/></small></span>
  </button>;
}

function SectionHeading({title,onView,viewLabel="View all",figures,figurePosition="after",animated=false}:{title:string;onView:()=>void;viewLabel?:string;figures?:"pair"|"single"|"upcoming";figurePosition?:"before"|"after";animated?:boolean}) {
  const accents = figures === "pair"
    ? [{ avatar:"/images/friend-circle-previews/arjun.webp", color:"#8dbfe7" }, { avatar:"/images/friend-circle-previews/mira.webp", color:"#e9a0ae" }]
    : figures === "single" ? [{ avatar:"/images/friend-circle-previews/tara.webp", color:"#c6abe8" }]
    : figures === "upcoming" ? [{ avatar:"/images/friend-circle-previews/rohan.webp", color:"#a2d995" }] : [];
  return <div className="circle-v2-heading">
    <div className="circle-v2-heading-title">
      <h2>{title}</h2>
      {accents.length > 0 && <div className="circle-v2-heading-crew" data-position={figurePosition} data-figures={figures} aria-hidden="true">
        {accents.map((accent) => <div className="circle-v2-heading-person" key={accent.avatar}>
          <StickmanBody label="" avatar={accent.avatar} statusId="available" color={accent.color} compact animate={animated}/>
        </div>)}
      </div>}
    </div>
    <button type="button" onClick={onView} aria-label={`${viewLabel} ${title.toLowerCase()}`}><ArrowUpRight size={21}/></button>
  </div>;
}
function AlbumCard({album,members,onClick}:{album:CircleMemoryAlbum;members:CircleMember[];onClick:()=>void}) {return <button type="button" className={`circle-v2-album-card${album.coverUrl?"":" is-conversation-cover"}`} onClick={onClick}>{album.coverUrl?<img src={album.coverUrl} alt=""/>:<span className="circle-v2-album-symbol" aria-hidden="true"><MessageCircle size={42}/><span>✦</span></span>}<span><strong>{album.title}</strong>{album.description&&<em>{album.description}</em>}<small>{album.itemCount} {album.itemCount===1?"moment":"moments"} · by {nameFor(members,album.creatorId)} · {relativeWhen(album.updatedAt)}</small></span></button>}
function MediaHighlightCard({item,name,onClick}:{item:CircleTimelineItem;name:string;onClick:()=>void}) {return <button type="button" className="circle-v2-media-card" onClick={onClick}>{item.mediaUrl&&(item.mediaType?.toLowerCase()==="video"?<video src={item.mediaUrl} muted playsInline preload="metadata"/>:<img src={item.mediaUrl} alt=""/>)}<span><small>{name} · Feed post</small><strong>{item.title||"A moment worth keeping"}</strong></span></button>}
function PostChooser({posts,selected,onToggle}:{posts:CircleMemoryPost[];selected:string[];onToggle:(id:string)=>void}) {return posts.length?<div className="circle-v2-post-grid">{posts.map((post)=><button type="button" key={post.id} className="circle-v2-post-choice" aria-pressed={selected.includes(post.id)} onClick={()=>onToggle(post.id)}>{post.mediaUrl?(post.mediaType?.toLowerCase()==="video"?<video src={post.mediaUrl} muted playsInline preload="metadata"/>:<img src={post.mediaUrl} alt=""/>):<span>{post.caption||"Circle post"}</span>}{selected.includes(post.id)&&<span className="circle-v2-post-check"><Check size={16}/></span>}</button>)}</div>:<div className="circle-v2-compact-empty">No posts yet. You can create the collection now and add moments or chat messages later.</div>}


function PreviewHighlightCards(){return <div className="circle-v2-preview-block circle-v2-preview-bleed"><div className="circle-v2-preview-highlight-rail"><div className="circle-v2-preview-highlight"><img src="/images/friend-circle-previews/happening-game-night.webp" alt="Friends laughing at a game night"/><span className="circle-v2-preview-highlight-text"><small>Mira · yesterday</small><strong>Last night was a movie</strong></span></div><div className="circle-v2-preview-highlight"><img src="/images/friend-circle-previews/memory-rooftop-v2.webp" alt="Friends dancing together on a rooftop"/><span className="circle-v2-preview-highlight-text"><small>Rohan · 2 days ago</small><strong>One more before we go</strong></span></div></div></div>;}

const PREVIEW_COLLECTIONS = [
  { image: "/images/friend-circle-previews/collection-aman-truths.webp", title: "Aman’s top 10 truths", byline: "Curated by Aman", caption: "The questions that started everything." },
  { image: "/images/friend-circle-previews/collection-worst-predictions-pair.webp", title: "Worst predictions", byline: "From your Circle", caption: "Screenshots nobody let us forget." },
  { image: "/images/friend-circle-previews/collection-dares-pair.webp", title: "Dares we actually did", byline: "Proof worth keeping", caption: "The brave, the ridiculous, the recorded." },
] as const;

function PreviewCollectionCard({image,title,byline,caption,onClick}:{image:string;title:string;byline:string;caption:string;onClick?:()=>void}){return <button type="button" className="circle-v2-medium-card circle-v2-collection-card" onClick={onClick}><img src={image} alt=""/><span className="circle-v2-medium-shade"/><span className="circle-v2-medium-copy"><small className="circle-v2-collection-byline">{byline}</small><strong>{title}</strong><span className="circle-v2-collection-caption">{caption}</span></span></button>;}

function PreviewCollectionCards({onOpen}:{onOpen:(id:string)=>void}){const ids=["aman-truths","worst-predictions","dares-did"];return <CircleSceneReel label="Sample Play collections" className="circle-v2-medium-reel">{PREVIEW_COLLECTIONS.map((collection,index)=><PreviewCollectionCard key={collection.title} {...collection} onClick={()=>onOpen(ids[index])}/>)}</CircleSceneReel>;}

function PreviewMemoryCards({onOpen}:{onOpen:(id:string)=>void}){return <CircleSceneReel label="Sample Circle memories" className="circle-v2-medium-reel"><button type="button" className="circle-v2-medium-card circle-v2-preview-memory" onClick={()=>onOpen("rooftop-nights")}><img src="/images/friend-circle-previews/memory-rooftop-v2.webp" alt=""/><span className="circle-v2-medium-shade"/><span className="circle-v2-medium-copy"><strong>Rooftop nights</strong></span></button><button type="button" className="circle-v2-medium-card circle-v2-preview-memory circle-v2-preview-memory--afterhours" onClick={()=>onOpen("after-hours")}><img src="/images/friend-circle-previews/memory-afterhours-v2.webp" alt=""/><span className="circle-v2-medium-shade"/><span className="circle-v2-medium-copy"><strong>After hours</strong></span></button></CircleSceneReel>;}

