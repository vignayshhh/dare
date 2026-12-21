"use client";
import { useState } from "react";
import { PlayResponseScreen } from "@/components/screens/PlayResponseScreen";

export default function ResponsePreviewPage() {
  const [kind, setKind] = useState<"truth" | "dare" | null>(null);
  if (process.env.NODE_ENV !== "development") return null;
  if (kind) return <PlayResponseScreen key={kind} preview kind={kind} actorName={kind === "truth" ? "Aanya" : "Rohan"} prompt={kind === "truth" ? "What is your most chaotic habit?" : "Sing the chorus in public."} onBack={() => setKind(null)} onPass={async () => {}} onSend={async () => {}} />;
  return <main className="min-h-dvh bg-[#0d0f10] px-6 py-16 text-white"><div className="mx-auto max-w-md"><p className="text-xs uppercase tracking-widest text-white/40">Local design preview</p><h1 className="my-5 text-3xl font-bold">Your turn.</h1><p className="mb-8 text-sm text-white/50">Try the same response screens connected to Activity. Nothing is posted.</p><button className="mb-4 block min-h-14 w-full rounded-2xl bg-white px-5 text-left font-bold text-black" onClick={() => setKind("truth")}>Answer Aanya’s truth</button><button className="block min-h-14 w-full rounded-2xl bg-white/10 px-5 text-left font-bold" onClick={() => setKind("dare")}>Respond to Rohan’s dare</button></div></main>;
}
