"use client";

import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { circleMemoriesService, type CircleMemoryAlbum } from "@/middleware/services/circle-memories.service";
import "./add-post-to-memory-sheet.css";

export function AddPostToMemorySheet({ circleId, postId, userId, onClose }: { circleId: string; postId: string; userId: string; onClose: () => void }) {
  const [albums,setAlbums]=useState<CircleMemoryAlbum[]>([]);
  const [hasMore,setHasMore]=useState(false);
  const [loadingMore,setLoadingMore]=useState(false);
  const [loading,setLoading]=useState(true);
  const [available,setAvailable]=useState(true);
  const [creating,setCreating]=useState(false);
  const [title,setTitle]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [saved,setSaved]=useState<string[]>([]);
  useEffect(()=>{let alive=true;void circleMemoriesService.list(circleId,50).then((items)=>{if(alive){setAlbums(items);setHasMore(items.length===50);setAvailable(true);}}).catch(()=>{if(alive){setError("Memories are being set up. Try again later.");setAvailable(false);}}).finally(()=>{if(alive)setLoading(false);});return()=>{alive=false;};},[circleId]);
  const add=async(id:string)=>{setBusy(true);setError("");try{await circleMemoriesService.addPosts(id,[postId]);setSaved((current)=>[...current,id]);}catch(e){setError(e instanceof Error?e.message:"Could not add post.");}finally{setBusy(false);}};
  const create=async()=>{if(!title.trim())return;setBusy(true);setError("");try{const id=await circleMemoriesService.create({circleId,title,description:"",visibility:"circle",contribution:"all",postIds:[postId],coverPostId:null});setSaved((current)=>[...current,id]);setAlbums(await circleMemoriesService.list(circleId));setCreating(false);setTitle("");}catch(e){setError(e instanceof Error?e.message:"Could not create memory.");}finally{setBusy(false);}};
  return <div className="circle-memory-sheet-backdrop" role="presentation" onClick={onClose}><section role="dialog" aria-modal="true" aria-label="Add to memory" className="circle-memory-sheet" onClick={(event)=>event.stopPropagation()}><header><div><small>SAVE THIS MOMENT</small><h2>Add to memory</h2></div><button type="button" onClick={onClose} aria-label="Close"><X size={20}/></button></header><p>Keep this original post in a shared Circle memory. It stays in the feed, too.</p>{loading?<p>Loading memories…</p>:<div className="circle-memory-sheet-list">{albums.map((album)=><button type="button" key={album.id} disabled={busy||saved.includes(album.id)||(album.contribution==="creator"&&album.creatorId!==userId)} onClick={()=>void add(album.id)}><span className="cover">{album.coverUrl&&<img src={album.coverUrl} alt=""/>}</span><span><strong>{album.title}</strong><small>{album.itemCount} moments{album.contribution==="creator"&&album.creatorId!==userId?" · Creator only":""}</small></span>{saved.includes(album.id)?<Check size={19}/>:<Plus size={19}/>}</button>)}</div>}{hasMore&&<button type="button" className="circle-memory-sheet-more" disabled={loadingMore} onClick={async()=>{setLoadingMore(true);try{const next=await circleMemoriesService.list(circleId,50,albums.length);setAlbums((current)=>[...current,...next]);setHasMore(next.length===50);}catch{setError("Could not load more memories.");}finally{setLoadingMore(false);}}}>{loadingMore?"Loading…":"See more memories"}</button>}{creating?<div className="circle-memory-sheet-create"><label>New memory name<input value={title} maxLength={100} onChange={(event)=>setTitle(event.target.value)} placeholder="The rooftop night" autoFocus/></label><button type="button" disabled={busy||!title.trim()} onClick={()=>void create()}>Create and add post</button></div>:available&&<button type="button" className="circle-memory-sheet-new" onClick={()=>setCreating(true)}><Plus size={18}/> Create a new memory</button>}{saved.length>0&&<button type="button" className="circle-memory-sheet-done" onClick={onClose}>Done</button>}{error&&<p role="alert" className="circle-v2-error">{error}</p>}</section></div>;
}
