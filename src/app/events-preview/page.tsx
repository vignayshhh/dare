"use client";

import { useEffect, useState } from "react";
import { CircleEventsExperience } from "@/components/circles/CircleEventsExperience";
import type { Circle } from "@/backend/repositories/CircleRepository";

export default function EventsPreviewPage() {
  const [userId, setUserId] = useState("mock-organiser");
  useEffect(() => { if (new URLSearchParams(window.location.search).get("role") === "member") setUserId("mock-meera"); }, []);
  if (process.env.NEXT_PUBLIC_DARE_EVENTS_MOCK !== "true") {
    return <main className="min-h-screen bg-[#090909] p-8 text-white"><h1 className="text-2xl font-black">Event preview disabled</h1><p className="mt-2 text-[#a1a1aa]">Set NEXT_PUBLIC_DARE_EVENTS_MOCK=true locally to enable the removable mock preview.</p></main>;
  }
  const circle: Circle = { id: "mock-circle", chatEpoch: "mock", ownerId: "mock-organiser", name: "The Usuals", avatar: "", invitePermission: "members", darrenEnabled: false, createdAt: new Date().toISOString(), members: [{ id: "mock-organiser", name: "Vignesh", avatar: "" }, { id: "mock-meera", name: "Meera", avatar: "" }, { id: "mock-rahul", name: "Rahul", avatar: "" }, { id: "mock-isha", name: "Isha", avatar: "" }] };
  return <main className="fixed inset-0 z-0 overflow-y-auto overscroll-contain bg-[#090909] [scrollbar-width:thin]">
    <CircleEventsExperience circle={circle} userId={userId} onBack={() => undefined} onCreatePost={() => undefined} onCreateDare={() => undefined} onCreateInteraction={() => undefined} />
  </main>;
}
