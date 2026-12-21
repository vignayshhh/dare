"use client";

import { useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ChevronRight, Search, UserRound, Palette, Users, Image, MessageCircle, Zap, Sparkles, Shield, Bell, LockKeyhole, CircleHelp, LogOut, Check, Bot } from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { useAuthStore } from "@/stores/useAuthStore-v2";
import { useAppearanceStore } from "@/stores/useAppearanceStore";
import { authService } from "@/middleware/services/auth-v2.service";
import { circlesService } from "@/middleware/services/circles.service";
import styles from "./ProfileSettingsScreen.module.css";

type Detail = "appearance" | "darren" | "account" | "notifications" | "privacy" | "help";
type Destination = "edit" | "stickman" | "friends" | "posts" | "truths" | "dares" | "aura";
type Entry = { label: string; icon: ComponentType<{ size?: number }>; target: Detail | Destination; keywords?: string };
const groups: { title: string; entries: Entry[] }[] = [
  { title: "Make it yours", entries: [{ label: "Edit profile", icon: UserRound, target: "edit", keywords: "name username bio photo" }, { label: "Your stickman", icon: Sparkles, target: "stickman", keywords: "avatar character" }, { label: "Appearance", icon: Palette, target: "appearance", keywords: "theme dark light" }] },
  { title: "Your people & activity", entries: [{ label: "Friends & close friends", icon: Users, target: "friends" }, { label: "Your posts", icon: Image, target: "posts" }, { label: "Your truths", icon: MessageCircle, target: "truths" }, { label: "Your dares", icon: Zap, target: "dares" }, { label: "Aura", icon: Sparkles, target: "aura" }] },
  { title: "Your experience", entries: [{ label: "Darren preferences", icon: Bot, target: "darren", keywords: "suggestions messages privacy" }, { label: "Notifications", icon: Bell, target: "notifications" }, { label: "Privacy & sharing", icon: Shield, target: "privacy" }] },
  { title: "Account & help", entries: [{ label: "Account & security", icon: LockKeyhole, target: "account", keywords: "email password login" }, { label: "Using DARE", icon: CircleHelp, target: "help" }] },
];
const detailTitles: Record<Detail, string> = { appearance: "Appearance", darren: "Darren preferences", account: "Account & security", notifications: "Notifications", privacy: "Privacy & sharing", help: "Using DARE" };
const destinations = new Set<string>(["edit", "stickman", "friends", "posts", "truths", "dares", "aura"]);

export function ProfileSettingsScreen({ onBack, onNavigate, onLogout }: { onBack: () => void; onNavigate: (target: Destination) => void; onLogout: () => Promise<void> }) {
  const user = useAuthStore(state => state.user);
  const theme = useAppearanceStore(state => state.theme);
  const setTheme = useAppearanceStore(state => state.setTheme);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [query, setQuery] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [preferences, setPreferences] = useState<{ analyzeMessages: boolean; mutedCategories: string[] } | null>(null);
  const [permission, setPermission] = useState<string>("Checking…");
  useEffect(() => { setPermission(typeof Notification === "undefined" ? "Not available in this browser" : Notification.permission === "granted" ? "Allowed on this device" : Notification.permission === "denied" ? "Blocked on this device" : "Not granted on this device"); }, []);
  useEffect(() => {
    if (detail !== "darren") return;
    let active = true;
    circlesService.darrenPreferences().then(value => { if (active) setPreferences(value); }).catch(() => { if (active) setError("Could not load Darren preferences. Go back and try again."); });
    return () => { active = false; };
  }, [detail]);
  const run = async (work: () => Promise<void>) => { if (busy) return; setBusy(true); setError(""); setFeedback(""); try { await work(); } catch { setError("That didn’t work. Please try again."); } finally { setBusy(false); } };
  const open = (target: Detail | Destination) => { setError(""); setFeedback(""); setConfirmLogout(false); if (destinations.has(target)) onNavigate(target as Destination); else setDetail(target as Detail); };
  const saveDarren = (next: NonNullable<typeof preferences>) => void run(async () => { await circlesService.setDarrenPreferences(next); setPreferences(next); setFeedback("Preferences saved."); });
  const visibleGroups = groups.map(group => ({ ...group, entries: group.entries.filter(entry => `${entry.label} ${entry.keywords || ""} ${group.title}`.toLowerCase().includes(query.trim().toLowerCase())) })).filter(group => group.entries.length);
  const back = () => { if (detail) { setDetail(null); setFeedback(""); setError(""); } else onBack(); };
  return createPortal(
    <div className={styles.screen}>
      <div className={styles.container}>
        <header className={styles.header}><button type="button" onClick={back} aria-label={detail ? "Back to settings" : "Back to profile"} disabled={busy}><ArrowLeft size={22} /></button><span>{detail ? "SETTINGS" : "YOUR SPACE"}</span></header>
        <main className={styles.main}>
          <h1>{detail ? detailTitles[detail] : "Settings & activity"}</h1>
          {!detail && <>
            <button className={styles.identity} onClick={() => open("edit")}><Avatar src={user?.avatar} userId={user?.id} size={52} clickable={false} alt={user?.displayName || "Your profile"} /><span><strong>{user?.displayName || "Your profile"}</strong><small>@{user?.username}</small></span><ChevronRight size={19} /></button>
            <label className={styles.search}><Search size={18} /><input aria-label="Search settings" placeholder="Find a setting" value={query} onChange={event => setQuery(event.target.value)} /></label>
            {visibleGroups.map(group => <section className={styles.group} key={group.title}><h2>{group.title}</h2>{group.entries.map(entry => <button className={styles.row} key={entry.target} onClick={() => open(entry.target)}><entry.icon size={20} /><span>{entry.label}</span><ChevronRight size={17} /></button>)}</section>)}
            {!visibleGroups.length && <p className={styles.copy}>No settings match “{query}”. Try profile, friends or appearance.</p>}
            {!query && <div className={styles.logout}>{confirmLogout ? <><p>Log out of @{user?.username}?</p><div className={styles.buttons}><button disabled={busy} onClick={() => setConfirmLogout(false)}>Stay here</button><button disabled={busy} onClick={() => void run(onLogout)}>{busy ? "Logging out…" : "Log out"}</button></div></> : <button className={styles.row} onClick={() => setConfirmLogout(true)}><LogOut size={20} /><span>Log out</span></button>}</div>}
          </>}
          {detail === "appearance" && <><p className={styles.copy}>Choose the look of DARE on this device.</p>{([{ value: "dark-premium", label: "Dark", hint: "Charcoal surfaces and soft accents" }, { value: "pop-social", label: "Light", hint: "A brighter canvas" }] as const).map(option => <button key={option.value} className={styles.choice} aria-pressed={theme === option.value} onClick={() => setTheme(option.value)}><span><strong>{option.label}</strong><small>{option.hint}</small></span>{theme === option.value && <Check size={20} />}</button>)}</>}
          {detail === "account" && <><section className={styles.group}><h2>Signed in as</h2><p className={styles.accountValue}>{user?.email || "Email unavailable"}</p><p className={styles.copy}>Your sign-in email is separate from your public username.</p></section><section className={styles.group}><h2>Password</h2><p className={styles.copy}>Send a secure password reset link to your email.</p><button className={styles.primary} disabled={busy || !user?.email || !!feedback} onClick={() => void run(async () => { if (user?.email) { await authService.requestPasswordReset(user.email); setFeedback("Password reset link sent. Check your inbox."); } })}>{busy ? "Sending…" : "Send password reset link"}</button></section></>}
          {detail === "darren" && <><p className={styles.copy}>Choose whether your Circle messages can generate activity suggestions from Darren. Suggestions still need someone to act on them.</p>{!preferences && !error && <p role="status" className={styles.copy}>Loading preferences…</p>}{preferences && <><label className={styles.toggle}><span><strong>Analyze my messages</strong><small>Allow Darren to suggest activities from your messages.</small></span><input type="checkbox" checked={preferences.analyzeMessages} disabled={busy} onChange={event => saveDarren({ ...preferences, analyzeMessages: event.target.checked })} /></label><p className={styles.copy}>Circle owners control whether Darren is enabled in each Circle. Your personal choice applies to your messages.</p>{preferences.mutedCategories.length > 0 && <section className={styles.group}><h2>Muted suggestions</h2>{preferences.mutedCategories.map(category => <button className={styles.row} disabled={busy} key={category} onClick={() => saveDarren({ ...preferences, mutedCategories: preferences.mutedCategories.filter(item => item !== category) })}><span>{category}</span><small>Unmute</small></button>)}</section>}</>}</>}
          {detail === "notifications" && <><section className={styles.group}><h2>Device permission</h2><p className={styles.accountValue}>{permission}</p><p className={styles.copy}>Manage permission in your phone’s app settings or this browser’s site settings. Device permission alone does not enable push delivery.</p></section><section className={styles.group}><h2>Activity in DARE</h2><p className={styles.copy}>Check Activity for updates from your friends and your play. Notification categories and quiet hours are not configurable here yet.</p></section></>}
          {detail === "privacy" && <><section className={styles.group}><h2>Your people</h2><p className={styles.copy}>Review your friends and close-friends list.</p><button className={styles.row} onClick={() => open("friends")}><Users size={20} /><span>Friends & close friends</span><ChevronRight size={17} /></button></section><section className={styles.group}><h2>Messages & Darren</h2><p className={styles.copy}>You decide whether Darren can use your Circle messages for activity suggestions.</p><button className={styles.row} onClick={() => open("darren")}><Bot size={20} /><span>Darren preferences</span><ChevronRight size={17} /></button></section><section className={styles.group}><h2>Sharing</h2><p className={styles.copy}>Review the audience shown when creating a post or activity. This screen does not change the audience of existing content.</p></section></>}
          {detail === "help" && <div className={styles.help}>{[{ title: "Make your profile yours", text: "Edit your photo, display name, username and bio. Customize your stickman from Make it yours." }, { title: "Find your people", text: "Use Friends & close friends to review your connections. Circles keep your group’s conversations and activities together." }, { title: "Your play, in one place", text: "Open Your truths and Your dares to revisit your activity. Aura opens your current score and details." }, { title: "Control Darren", text: "Manage message analysis and unmute suggestion categories in Darren preferences." }, { title: "Photo or microphone access", text: "If an upload or recording is blocked, review camera, microphone and photo permissions in your device or browser settings." }].map(item => <section className={styles.group} key={item.title}><h2>{item.title}</h2><p className={styles.copy}>{item.text}</p></section>)}</div>}
          {error && <p className={styles.error} role="alert">{error}</p>}{feedback && <p className={styles.feedback} role="status">{feedback}</p>}
        </main>
      </div>
    </div>, document.body,
  );
}
