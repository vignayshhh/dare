"use client";

import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, Camera, ChevronDown, ChevronRight, MessageCircle, Pencil, Smile, UsersRound } from "lucide-react";
import { useGroupIdentity, type IdentityEntry } from "@/hooks/useGroupIdentity";
import { useCircleMembers } from "@/hooks/useCircleMembers";
import { useMembersPreview } from "@/hooks/useMembersPreview";
import { useShowcaseMode } from "@/hooks/useShowcaseMode";
import { circlesService, type Circle } from "@/middleware/services/circles.service";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useCirclesStore } from "@/stores/useCirclesStore";
import { MemberShowcase, type GroupShowcaseSlide } from "./members/MemberShowcase";
import { previewPeople } from "./members/membersPreview";
import { profileFor } from "./members/model";
import { IdentitySections } from "./IdentitySections";
import { IdentityDialog } from "./IdentityDialog";
import { GroupSharedMedia } from "./GroupSharedMedia";
import { CircleConversationMemories } from "./CircleConversationMemories";
import { identityPreviewCircle, identityPreviewEntries } from "./identityPreview";
import "./group-identity.css";

const noSeed: IdentityEntry[] = [];
const chapters = [
  ["about", "About our group"], ["rule", "Our group rules"],
  ["origin", "How we met"], ["bucket", "Our bucket list"],
  ["tradition", "Our traditions"], ["lore", "Group lore"],
];
type Editor = "profile" | "avatar" | "name";
type Identity = ReturnType<typeof useGroupIdentity>;
type InfoTab = "archives" | "rule" | "origin" | "bucket" | "tradition" | "lore" | "actions";
const infoTabs: [InfoTab,string][] = [["archives","The good stuff"],["rule","Rules"],["origin","How we met"],["bucket","Bucket list"],["tradition","Traditions"],["lore","Group lore"],["actions","Group actions"]];

function LiveGangShowcase({ circle, userId, onOpen, groupSlide }: { circle: Circle; userId: string; onOpen: (id: string) => void; groupSlide: GroupShowcaseSlide }) {
  const members = useCircleMembers(circle.id, userId);
  return <MemberShowcase members={circle.members} roleFor={id => profileFor(members.entries, id)?.title} onOpen={onOpen} groupSlide={groupSlide}/>;
}

function PreviewGangShowcase({ circleId, userId, onOpen, groupSlide }: { circleId: string; userId: string; onOpen: (id: string) => void; groupSlide: GroupShowcaseSlide }) {
  const members = useMembersPreview(`${circleId}:${userId}`);
  return <MemberShowcase members={previewPeople} roleFor={id => profileFor(members.entries, id)?.title} onOpen={onOpen} groupSlide={groupSlide}/>;
}

function RooftopCover() {
  return <div className="identity-portrait" aria-hidden="true">
    <svg viewBox="0 0 400 270" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <circle cx="310" cy="72" r="42" fill="#ded9ab" />
      <g fill="#758575"><circle cx="66" cy="39" r="2"/><circle cx="154" cy="60" r="1.5"/><circle cx="360" cy="31" r="1.5"/></g>
      <path fill="#45584e" d="M0 148l44-11v-15h32v8l48-6v-26h34v19l41-7v-22h47v13l39-7V74h29v18l42-8V67h44v180H0z"/>
      <path fill="#25392f" d="M0 159l400-43v154H0z"/>
      <path stroke="#d9dfbe" opacity=".5" d="m0 159 400-43"/>
    </svg>
  </div>;
}

function formatSince(value: string) {
  const date = new Date(value.length === 10 ? value + "T12:00:00" : value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en", { month: "short", year: "numeric" });
}

function IdentityEditor({ mode, identity, profile, avatar, picture, name, canRename, preview, onRename, onClose, changeMode }: {
  mode: Editor; identity: Identity; profile?: IdentityEntry; avatar?: IdentityEntry; picture: string; name: string; canRename: boolean; preview: boolean;
  onRename: (name: string) => Promise<void>; onClose: () => void; changeMode: (mode: Editor) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [file, setFile] = useState<File>();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const values = new FormData(event.currentTarget);
    const get = (key: string) => String(values.get(key) || "").trim();
    setError(""); setBusy(true);
    try {
      if (mode === "name") {
        if (!get("name")) throw new Error("Enter a group name.");
        await onRename(get("name"));
      } else if (mode === "avatar") {
        if (!file) throw new Error("Choose a group picture.");
        await identity.save({ kind: "avatar", id: avatar?.id, title: "Group picture" }, file);
      } else {
        await identity.save({ kind: "profile", id: profile?.id, title: get("tagline"), description: get("about"), date: get("since"), displayName: profile?.displayName }, file);
      }
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your changes couldn’t be saved. Try again.");
    } finally { setBusy(false); }
  }
  return <IdentityDialog title={mode === "profile" ? "Edit group identity" : mode === "name" ? "Group name" : "Group picture"} onClose={onClose} busy={busy}>
    <form className="identity-form" onSubmit={submit}>
      {preview && <p className="identity-preview-note">You’re editing the sample yearbook on this device.</p>}
      {mode === "name" && <label>Group name<input name="name" required maxLength={80} defaultValue={name} /></label>}
      {mode === "profile" && <>
        <button type="button" className="identity-rename" onClick={() => changeMode("avatar")}><Camera size={16}/>Edit group picture</button>
        {canRename && <button type="button" className="identity-rename" onClick={() => changeMode("name")}>Rename {name}<Pencil size={15}/></button>}
        <label>Tagline<input name="tagline" maxLength={160} placeholder="What would everyone in the group say?" defaultValue={profile?.title} /></label>
        <label>About our group<textarea name="about" rows={5} maxLength={2500} defaultValue={profile?.description} placeholder="Introduce your people. What makes this group yours?" /></label>
        <label>Together since <small>Optional</small><input name="since" type="date" defaultValue={profile?.date} /></label>
      </>}
      {mode === "avatar" && <div className="identity-editor-picture">{/^(https?:\/\/|blob:|data:image\/|\/)/.test(picture) ? <img src={picture} alt="Current group picture" /> : picture || name.slice(0, 1)}</div>}
      {mode !== "name" && <label>{mode === "avatar" ? "Choose a group picture" : "Change cover photo"}<input type="file" required={mode === "avatar"} accept="image/jpeg,image/png,image/webp" onChange={event => setFile(event.target.files?.[0])} /></label>}
      {error && <p role="alert">{error}</p>}
      <button className="identity-submit" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
    </form>
  </IdentityDialog>;
}

function IdentityBook({ circle, userId, preview, showcase, switchMode, onBack, onOpenMembers, onOpenMember, onOpenCollections, onOpenChat, onExitCircle }: {
  circle: Circle; userId: string; preview: boolean; showcase: boolean; switchMode: (preview: boolean) => void; onBack: () => void;
  onOpenMembers: () => void; onOpenMember: (id: string) => void; onOpenCollections: () => void; onOpenChat: () => void; onExitCircle: () => void;
}) {
  const identity = useGroupIdentity(circle.id, userId, preview, preview ? identityPreviewEntries : noSeed);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [jokesOpen, setJokesOpen] = useState(false);
  const [debatesOpen, setDebatesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<InfoTab>("archives");
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsError, setSettingsError] = useState("");
  function jumpTo(id: string) {
    setIndexOpen(false);
    if (infoTabs.some(([tab]) => tab === id)) setActiveTab(id as InfoTab);
    requestAnimationFrame(() => {
      const section = document.getElementById(id === "about" ? "identity-about" : "identity-info-content");
      if (!section) return;
      section.tabIndex = -1;
      section.focus({ preventScroll: true });
      section.scrollIntoView({ block: "start" });
    });
  }
  const group = preview ? identityPreviewCircle : circle;
  const profile = identity.entries.find(item => item.kind === "profile");
  const avatar = identity.entries.find(item => item.kind === "avatar");
  const name = preview ? profile?.displayName || group.name : group.name;
  const picture = avatar?.mediaUrl || group.avatar;
  const groupSlide: GroupShowcaseSlide = { name, caption: "The gang", image: profile?.mediaUrl, avatar: picture, fallback: <RooftopCover/>, onOpen: onOpenMembers };
  const about = profile?.description || "";
  const firstParagraph = about.split(/\n\s*\n/)[0];
  const excerpt = firstParagraph.length > 170 ? firstParagraph.slice(0, 167).replace(/\s+\S*$/, "") + "…" : firstParagraph;
  const since = formatSince(profile?.date || group.createdAt || "");
  const canRename = preview || circle.ownerId === userId;
  async function changeInvitePermission(value: string) {
    if (preview || circle.ownerId !== userId) return;
    setSettingsBusy(true); setSettingsError("");
    try { await circlesService.manage(circle.id, "invite_permission", value); await useCirclesStore.getState().load(userId); }
    catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not update invitations."); }
    finally { setSettingsBusy(false); }
  }
  async function leaveCircle() {
    if (preview || !window.confirm(circle.ownerId === userId ? `Archive ${circle.name}? Everyone will lose access, while shared content is retained.` : `Leave ${circle.name}? You will need a new invitation to return.`)) return;
    setSettingsBusy(true); setSettingsError("");
    try { await circlesService.manage(circle.id, circle.ownerId === userId ? "delete" : "leave"); await useCirclesStore.getState().load(userId); onExitCircle(); }
    catch (error) { setSettingsError(error instanceof Error ? error.message : "Could not update this Circle."); setSettingsBusy(false); }
  }
  const creator = group.members.find(member => member.id === (preview ? "sample-mira" : circle.ownerId));
  async function rename(value: string) {
    if (preview) await identity.save({ kind: "profile", id: profile?.id, title: profile?.title || "", description: about, date: profile?.date, displayName: value });
    else {
      await circlesService.manage(circle.id, "rename", value);
      await useCirclesStore.getState().load(userId);
    }
  }
  return <main aria-label="Group identity" className="identity-screen">
    <div className="identity-page">
      <header className="identity-nav">
        <button type="button" className="identity-back" aria-label="Back to Friends Circle" onClick={onBack}><ArrowLeft size={22}/></button>
        <span>Group info</span>
        {showcase && <div className="identity-mode" aria-label="Choose yearbook">
          <button aria-pressed={!preview} onClick={() => switchMode(false)}>Your Circle</button>
          <button aria-pressed={preview} onClick={() => switchMode(true)}>Preview</button>
        </div>}
      </header>
      <section className="identity-gang" aria-label={`${name} and the gang`}>
        <h1 className="identity-visually-hidden">{name}</h1>
        {preview ? <PreviewGangShowcase circleId={circle.id} userId={userId} onOpen={onOpenMember} groupSlide={groupSlide}/> : <LiveGangShowcase circle={circle} userId={userId} onOpen={onOpenMember} groupSlide={groupSlide}/>}
      </section>
      {identity.error && <p role="alert" className="identity-load-error">{identity.error} <button onClick={identity.reload}>Try again</button></p>}
      {identity.loading ? <p className="identity-loading" role="status">Opening your yearbook…</p> : <>
        <section id="identity-about" className="identity-about">
          <h2>About our group</h2>
          {about ? <>
            <p>{expanded ? about : excerpt}</p>
            {(expanded || about === excerpt) && <IdentitySections identity={identity} members={group.members} userId={userId} activeKind="vibe" embeddedVibe />}
            {about !== excerpt && <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? "Read less" : "Read more"}<ChevronDown size={14}/></button>}
          </> : <><p>How would you introduce these people to a new friend?</p>{canRename && <button onClick={() => setEditor("profile")}>Write your introduction <Pencil size={14}/></button>}<IdentitySections identity={identity} members={group.members} userId={userId} activeKind="vibe" embeddedVibe /></>}
        </section>
        <GroupSharedMedia circleId={circle.id} members={group.members} preview={preview}/>
        <nav className="identity-info-tabs" aria-label="Group info sections">{infoTabs.map(([tab,label]) => <button type="button" key={tab} aria-current={activeTab===tab ? "page" : undefined} onClick={event => {setActiveTab(tab);event.currentTarget.scrollIntoView({block:"nearest",inline:"center",behavior:"smooth"});}}>{label}</button>)}</nav>
        <div id="identity-info-content" className="identity-info-content">
          {activeTab === "archives" && <section className="identity-archives" aria-label="Our group archives"><div className="identity-section-heading"><div><small>ONLY OUR CIRCLE GETS IT</small><h2>The good stuff</h2></div></div><div className="identity-archive-grid"><button className="identity-archive-card identity-archive-jokes" onClick={() => setJokesOpen(true)}><Smile size={24}/><strong>Inside jokes</strong><span>The lines we keep bringing back.</span><ArrowUpRight size={19}/></button><button className="identity-archive-card identity-archive-debates" onClick={() => setDebatesOpen(true)}><MessageCircle size={24}/><strong>Arguments & debates</strong><span>Saved conversations worth revisiting.</span><ArrowUpRight size={19}/></button><button className="identity-archive-card identity-archive-lore" onClick={() => setActiveTab("lore")}><BookOpen size={24}/><strong>Group lore</strong><span>The incidents that became stories.</span><ArrowUpRight size={19}/></button><button className="identity-archive-card identity-archive-collections" onClick={onOpenCollections}><Camera size={24}/><strong>Collections</strong><span>Photos, posts and messages saved together.</span><ArrowUpRight size={19}/></button></div></section>}
          {activeTab !== "archives" && activeTab !== "actions" && <IdentitySections identity={identity} members={group.members} userId={userId} activeKind={activeTab} />}
          {activeTab === "actions" && <section className="identity-management"><h2>Group actions</h2><button onClick={onOpenMembers}>View members & invitations <ChevronRight size={17}/></button><button onClick={() => setSettingsOpen(true)}>Permissions & membership <ChevronRight size={17}/></button><button onClick={onOpenChat}>Open group chat <ChevronRight size={17}/></button></section>}
        </div>
      </>}
      <div className="identity-byline">
        <div><span><UsersRound size={14}/> {group.members.length} {group.members.length === 1 ? "member" : "members"}</span>
          {since && <small>{profile?.date ? "Together since" : "Circle created"} {since}</small>}{creator && <small className="identity-creator">{creator.avatar && /^(https?:\/\/|\/)/.test(creator.avatar) ? <img src={creator.avatar} alt=""/> : <span>{creator.name.slice(0,1)}</span>} Created by {creator.name}</small>}</div>
        <div className="identity-tools"><button aria-label="Jump to chapter" className="identity-open-index" disabled={identity.loading} onClick={() => setIndexOpen(true)}><BookOpen size={18}/></button>
          {canRename && <button onClick={() => setEditor("profile")}><Pencil size={14} />Edit identity</button>}</div>
      </div>
    </div>
    {indexOpen && <IdentityDialog title="Chapters" onClose={() => setIndexOpen(false)}><nav className="identity-index" aria-label="Group identity chapters">{chapters.map(([id,label]) => <button key={id} onClick={() => jumpTo(id)}>{label}<ChevronRight size={16}/></button>)}</nav></IdentityDialog>}
    {jokesOpen && <IdentityDialog title="Inside jokes" onClose={() => setJokesOpen(false)}>{preview ? <div className="identity-joke-preview"><small>SHOWCASE PREVIEW</small><article><strong>The 3 AM biryani debate</strong><p>Four orders, three restaurants, and still no verdict.</p></article><article><strong>The missing slipper incident</strong><p>Rohan found it in the cab a week later.</p></article><button onClick={onOpenChat}>Open our group chat <ArrowUpRight size={16}/></button></div> : <CircleConversationMemories circleId={circle.id} members={group.members} userId={userId} onOpenPost={onOpenCollections}/>}</IdentityDialog>}
    {debatesOpen && <IdentityDialog title="Arguments & debates" onClose={() => setDebatesOpen(false)}><div className="identity-joke-preview">{preview ? <><small>SHOWCASE PREVIEW</small><article><strong>Chennai or Bangalore?</strong><p>The group still changes sides every time somebody visits.</p></article><article><strong>Biryani versus pizza</strong><p>The dinner vote that went on longer than dinner.</p></article></> : <p className="identity-inline-empty">Save a great exchange from group chat into a Collection to revisit the whole conversation here.</p>}<button onClick={onOpenCollections}>Browse saved conversations <ArrowUpRight size={16}/></button></div></IdentityDialog>}
    {settingsOpen && <IdentityDialog title="Permissions & membership" busy={settingsBusy} onClose={() => setSettingsOpen(false)}><div className="identity-settings-sheet">{preview ? <p className="identity-preview-note">The showcase Circle does not change your real group settings.</p> : <>{circle.ownerId === userId && <label>Who can invite members?<select value={circle.invitePermission} disabled={settingsBusy} onChange={event => void changeInvitePermission(event.target.value)}><option value="owner">Only the owner</option><option value="members">Everyone in this Circle</option></select></label>}<button onClick={onOpenMembers}>See members and invitations <ChevronRight size={17}/></button><button className="identity-settings-danger" disabled={settingsBusy} onClick={() => void leaveCircle()}>{circle.ownerId === userId ? "Archive Circle" : "Leave Circle"}</button>{settingsError && <p role="alert">{settingsError}</p>}</>}</div></IdentityDialog>}
    {editor && <IdentityEditor key={editor} mode={editor} identity={identity} profile={profile} avatar={avatar} picture={picture} name={name} preview={preview} canRename={canRename} onRename={rename} onClose={() => setEditor(null)} changeMode={setEditor} />}
  </main>;
}

export function GroupIdentityScreen({ onBack, onOpenMembers, onOpenMember, onOpenCollections, onOpenChat, onExitCircle }: { onBack: () => void; onOpenMembers: () => void; onOpenMember: (id: string) => void; onOpenCollections: () => void; onOpenChat: () => void; onExitCircle: () => void }) {
  const userId = useAuthStore(state => state.user?.id);
  const circle = useCirclesStore(state => state.userId === userId && state.ready ? state.circles.find(item => item.id === state.activeId) : undefined);
  const showcase = useShowcaseMode();
  const [sample, setSample] = useState(true);
  const preview = showcase && sample;
  if (!circle || !userId) return <main className="identity-screen"><button className="identity-back" onClick={onBack} aria-label="Back to Friends Circle"><ArrowLeft /></button><p className="identity-loading">Choose a Circle to open its yearbook.</p></main>;
  return <IdentityBook key={`${circle.id}:${userId}:${preview}`} circle={circle} userId={userId} showcase={showcase} preview={preview} switchMode={setSample} onBack={onBack} onOpenMembers={onOpenMembers} onOpenMember={onOpenMember} onOpenCollections={onOpenCollections} onOpenChat={onOpenChat} onExitCircle={onExitCircle}/>;
}
