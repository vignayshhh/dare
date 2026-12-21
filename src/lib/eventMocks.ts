import type { CircleEventSummary, EventActivity, EventAttendance, EventRsvp } from "@/backend/types/circleEvents";
import type { CircleMemory } from "@/backend/repositories/CircleRepository";

const iso = (offsetHours: number) => new Date(Date.now() + offsetHours * 3600000).toISOString();
const organiser = "mock-organiser";
const circleId = "mock-circle";

export const mockEvents: CircleEventSummary[] = [
  { id: "mock-complete-showcase", circleId, creatorId: organiser, organizerId: organiser, name: "Mira's rooftop birthday", description: "One complete Event preview: the plans, the live chaos, every result and the final slideshow.", eventType: "birthday", coverAssetId: "mock-cover-showcase", location: "Indiranagar rooftop", lifecycle: "completed", chapter: "after", confirmation: "confirmed", schedule: { startsAt: iso(-96), endsAt: iso(-90), timezone: "Asia/Calcutta" }, scheduleRevision: 1, version: 2, confirmedAt: iso(-120), completedAt: iso(-88), cancelledAt: null },
  { id: "mock-upcoming", circleId, creatorId: organiser, organizerId: organiser, name: "Rooftop birthday chaos", description: "Bring a camera, a questionable gift and your best story.", eventType: "birthday", coverAssetId: "mock-cover-party", location: "Mira's rooftop", lifecycle: "scheduled", chapter: "before", confirmation: "confirmed", schedule: { startsAt: iso(52), endsAt: iso(57), timezone: "Asia/Calcutta" }, scheduleRevision: 1, version: 1, confirmedAt: iso(-2), completedAt: null, cancelledAt: null },
  { id: "mock-live", circleId, creatorId: organiser, organizerId: organiser, name: "Midnight snack run", description: "The group chat made a plan. Somehow it is happening.", eventType: "hangout", coverAssetId: "mock-cover-live", location: "24/7 Diner", lifecycle: "live", chapter: "during", confirmation: "confirmed", schedule: { startsAt: iso(-1), endsAt: iso(3), timezone: "Asia/Calcutta" }, scheduleRevision: 1, version: 1, confirmedAt: iso(-25), completedAt: null, cancelledAt: null },
  { id: "mock-complete", circleId, creatorId: organiser, organizerId: organiser, name: "The night we kept", description: "86 moments, one spectacularly late arrival.", eventType: "party", coverAssetId: "mock-cover-memory", location: "The blue house", lifecycle: "completed", chapter: "after", confirmation: "confirmed", schedule: { startsAt: iso(-96), endsAt: iso(-90), timezone: "Asia/Calcutta" }, scheduleRevision: 1, version: 2, confirmedAt: iso(-120), completedAt: iso(-88), cancelledAt: null },
];

const photo = "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=900&q=80";
const photo2 = "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=900&q=80";
const voice = "/audio/party-room-music.mp3";
const showcaseMedia = {
  before: [
    "/images/events/rooftop.jpg",
    "/images/events/before-cake.jpg",
    "/images/events/before-venue.jpg",
  ],
  during: [
    "/images/events/during-dance.jpg",
    "/images/events/during-cake.jpg",
    "/images/events/during-party.jpg",
  ],
  after: [
    "/images/events/after-toast.jpg",
    "/images/events/after-group.jpg",
    "/images/events/after-night.jpg",
  ],
} as const;
export const mockActivities: EventActivity[] = [
  { id: "mock-a1", eventId: "mock-upcoming", sourceKind: "prediction", sourceId: "mock-prediction", activityKind: "prediction", actorId: "mock-rahul", chapter: "before", scheduleRevision: 1, occurredAt: iso(-2), metadata: { title: "Who arrives last?", body: "Vignesh will arrive last.", reason: "The prediction is still in play." } },
  { id: "mock-a2", eventId: "mock-upcoming", sourceKind: "event_media", sourceId: "mock-photo", activityKind: "moment", actorId: "mock-meera", chapter: "before", scheduleRevision: 1, occurredAt: iso(-1), metadata: { mediaUrl: photo, mediaType: "image", caption: "Decorations are almost ready." } },
  { id: "mock-a3", eventId: "mock-live", sourceKind: "event_media", sourceId: "mock-live-photo", activityKind: "moment", actorId: "mock-isha", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.5), metadata: { mediaUrl: photo2, mediaType: "image", caption: "The night is officially underway." } },
  { id: "mock-a4", eventId: "mock-complete", sourceKind: "dare", sourceId: "mock-dare", activityKind: "dare", actorId: organiser, chapter: "after", scheduleRevision: 1, occurredAt: iso(-86), metadata: { title: "The Oscar-worthy speech", result: "completed", reason: "Vignesh completed Meera's Dare." } },
  { id: "mock-a5", eventId: "mock-complete", sourceKind: "prediction", sourceId: "mock-prediction-done", activityKind: "prediction", actorId: "mock-rahul", chapter: "after", scheduleRevision: 1, occurredAt: iso(-85), metadata: { title: "Rahul called it", result: "resolved", reason: "He correctly predicted who would arrive last." } },
  { id: "mock-a6", eventId: "mock-complete", sourceKind: "event_media", sourceId: "mock-memory", activityKind: "moment", actorId: "mock-meera", chapter: "after", scheduleRevision: 1, occurredAt: iso(-84), metadata: { mediaUrl: photo, mediaType: "image", caption: "The cake moment." } },
  { id: "mock-a7", eventId: "mock-complete", sourceKind: "truth", sourceId: "mock-truth", activityKind: "truth", actorId: "mock-isha", chapter: "after", scheduleRevision: 1, occurredAt: iso(-83), metadata: { title: "A confession nobody expected", status: "resolved", reason: "A birthday truth answered with voice reactions." } },
  { id: "mock-a8", eventId: "mock-complete", sourceKind: "rumour", sourceId: "mock-rumour", activityKind: "rumour", actorId: "mock-rahul", chapter: "after", scheduleRevision: 1, occurredAt: iso(-82), metadata: { title: "The surprise was real", status: "resolved", reason: "The rumour was confirmed after the candles." } },
  { id: "mock-a9", eventId: "mock-complete", sourceKind: "deal", sourceId: "mock-deal", activityKind: "deal", actorId: "mock-meera", chapter: "after", scheduleRevision: 1, occurredAt: iso(-81), metadata: { title: "The birthday pact", status: "resolved", reason: "Everyone kept their promise." } },
  { id: "mock-a10", eventId: "mock-live", sourceKind: "event_media", sourceId: "mock-voice", activityKind: "voice", actorId: "mock-isha", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.25), metadata: { mediaUrl: voice, mediaType: "audio", caption: "Rahul's live reaction", durationSeconds: 8 } },
  { id: "mock-a11", eventId: "mock-upcoming", sourceKind: "dare", sourceId: "mock-dare-before", activityKind: "dare", actorId: "mock-meera", chapter: "before", scheduleRevision: 1, occurredAt: iso(-5), metadata: { title: "Bring the most chaotic gift", body: "Vignesh has to guess who brought it.", status: "open", mediaUrl: "https://images.unsplash.com/photo-1513159446162-54eb8b279a53?auto=format&fit=crop&w=1000&q=85", mediaType: "image", reason: "A Dare is waiting for the party." } },
  { id: "mock-a12", eventId: "mock-upcoming", sourceKind: "truth", sourceId: "mock-truth-before", activityKind: "truth", actorId: "mock-isha", chapter: "before", scheduleRevision: 1, occurredAt: iso(-4), metadata: { title: "Who knows the birthday person best?", body: "Answer before the candles arrive.", status: "open", reason: "Truth answers are still coming in." } },
  { id: "mock-a13", eventId: "mock-upcoming", sourceKind: "rumour", sourceId: "mock-rumour-before", activityKind: "rumour", actorId: "mock-rahul", chapter: "before", scheduleRevision: 1, occurredAt: iso(-3), metadata: { title: "There is a surprise guest", body: "Someone is travelling in from Pune.", status: "open", reason: "The Circle is watching the rumour." } },
  { id: "mock-a14", eventId: "mock-upcoming", sourceKind: "deal", sourceId: "mock-deal-before", activityKind: "deal", actorId: "mock-meera", chapter: "before", scheduleRevision: 1, occurredAt: iso(-2.5), metadata: { title: "The cake pact", body: "Nobody spoils the surprise before 8 PM.", status: "open", reason: "Four friends accepted the deal." } },
  { id: "mock-a15", eventId: "mock-upcoming", sourceKind: "promise", sourceId: "mock-promise-before", activityKind: "promise", actorId: "mock-organiser", chapter: "before", scheduleRevision: 1, occurredAt: iso(-2), metadata: { title: "Promise: bring the polaroid", body: "Meera promised to bring the camera.", status: "open", reason: "The promise is attached to the build-up." } },
  { id: "mock-a16", eventId: "mock-live", sourceKind: "dare", sourceId: "mock-dare-live", activityKind: "dare", actorId: "mock-rahul", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.8), metadata: { title: "Give the birthday speech", body: "One minute, no notes, maximum drama.", status: "completed", result: "completed", reason: "The proof is in the live stream." } },
  { id: "mock-a17", eventId: "mock-live", sourceKind: "prediction", sourceId: "mock-prediction-live", activityKind: "prediction", actorId: "mock-meera", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.6), metadata: { title: "Who cuts the first slice?", body: "Rahul predicts Meera.", status: "open", mediaUrl: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=85", mediaType: "image", reason: "Prediction is live until the cake arrives." } },
  { id: "mock-a18", eventId: "mock-live", sourceKind: "event_media", sourceId: "mock-live-photo-2", activityKind: "moment", actorId: "mock-rahul", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.4), metadata: { mediaUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=85", mediaType: "image", caption: "The dance floor has opinions." } },
  { id: "mock-a19", eventId: "mock-complete", sourceKind: "promise", sourceId: "mock-promise-done", activityKind: "promise", actorId: "mock-meera", chapter: "after", scheduleRevision: 1, occurredAt: iso(-80), metadata: { title: "The polaroid promise", body: "Delivered, developed and framed.", status: "resolved", result: "fulfilled", reason: "Promise fulfilled." } },
  { id: "mock-a20", eventId: "mock-complete", sourceKind: "event_media", sourceId: "mock-memory-2", activityKind: "moment", actorId: "mock-isha", chapter: "after", scheduleRevision: 1, occurredAt: iso(-79), metadata: { mediaUrl: "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=1000&q=85", mediaType: "image", caption: "The whole gang, finally together." } },
  { id: "mock-a21", eventId: "mock-live", sourceKind: "truth", sourceId: "mock-truth-live", activityKind: "truth", actorId: "mock-isha", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.35), metadata: { title: "The birthday confession", body: "Who almost spoiled the surprise in the group chat?", status: "resolved", reason: "Isha finally told the whole story." } },
  { id: "mock-a22", eventId: "mock-live", sourceKind: "rumour", sourceId: "mock-rumour-live", activityKind: "rumour", actorId: "mock-rahul", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.3), metadata: { title: "The mystery guest arrived", body: "The Pune rumour was true after all.", status: "resolved", reason: "The surprise landed right before the cake." } },
  { id: "mock-a23", eventId: "mock-live", sourceKind: "deal", sourceId: "mock-deal-live", activityKind: "deal", actorId: "mock-meera", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.2), metadata: { title: "One-song dance deal", body: "Everyone gets exactly one song to own the floor.", status: "resolved", result: "kept", reason: "Four songs, zero skips." } },
  { id: "mock-a24", eventId: "mock-live", sourceKind: "promise", sourceId: "mock-promise-live", activityKind: "promise", actorId: "mock-organiser", chapter: "during", scheduleRevision: 1, occurredAt: iso(-0.1), metadata: { title: "No phones for the toast", body: "One minute together without recording it.", status: "resolved", result: "fulfilled", reason: "The cameras went down and everyone stayed present." } },
  { id: "mock-a25", eventId: "mock-upcoming", sourceKind: "event_media", sourceId: "mock-ready-outfits", activityKind: "moment", actorId: "mock-isha", chapter: "before", scheduleRevision: 1, occurredAt: iso(-1.7), metadata: { mediaUrl: "/images/events/before-venue.jpg", mediaType: "image", caption: "Outfits approved after seventeen opinions." } },
  { id: "mock-a26", eventId: "mock-upcoming", sourceKind: "event_media", sourceId: "mock-ready-cake", activityKind: "moment", actorId: "mock-meera", chapter: "before", scheduleRevision: 1, occurredAt: iso(-1.4), metadata: { mediaUrl: "/images/events/before-cake.jpg", mediaType: "image", caption: "Cake collected. Candles somehow remembered." } },
  { id: "mock-a27", eventId: "mock-upcoming", sourceKind: "event_media", sourceId: "mock-ready-rooftop", activityKind: "moment", actorId: "mock-rahul", chapter: "before", scheduleRevision: 1, occurredAt: iso(-1.1), metadata: { mediaUrl: "/images/events/rooftop.jpg", mediaType: "image", caption: "Last-minute rooftop setup with the crew." } },
];

export const mockMemories: CircleMemory[] = [
  { id: "mock-memory-1", sourceTable: "dares", sourceId: "mock-dare", title: "The Oscar-worthy speech", kind: "dare", createdAt: iso(-86), mediaUrl: "/images/events/after-toast.jpg", mediaType: "image" },
  { id: "mock-memory-2", sourceTable: "truths", sourceId: "mock-truth", title: "A confession nobody expected", kind: "truth", createdAt: iso(-85), mediaUrl: "/images/events/after-group.jpg", mediaType: "image" },
  { id: "mock-memory-3", title: "A voice note from the dance floor", kind: "voice", createdAt: iso(-83), mediaUrl: voice, mediaType: "audio" },
];

export const mockAttendance: EventAttendance[] = [
  { user_id: "mock-meera", response: "going", respondedAt: iso(-10), acknowledgedScheduleRevision: 1, readiness: "ready" },
  { user_id: "mock-rahul", response: "going", respondedAt: iso(-8), acknowledgedScheduleRevision: 1, readiness: "on_my_way" },
  { user_id: "mock-isha", response: "maybe", respondedAt: iso(-6), acknowledgedScheduleRevision: 1, readiness: null },
  { user_id: "mock-organiser", response: "not_going", respondedAt: iso(-4), acknowledgedScheduleRevision: 1, readiness: null },
  { user_id: "mock-no-response", response: "no_response", respondedAt: null, acknowledgedScheduleRevision: 1, readiness: null },
];

export const isEventMockMode = () => {
  // Keep the removable preview isolated from the authenticated product. A
  // public env flag may enable the dedicated preview route, but never turns
  // mock data on inside the real Circle/Event experience in production.
  if (typeof window === "undefined") return false;
  if (window.sessionStorage.getItem("dare-events-friend-preview") === "true") return true;
  if (process.env.NODE_ENV === "production") return false;
  const isPreviewRoute = window.location.pathname === "/events-preview";
  if (!isPreviewRoute) return false;
  if (process.env.NEXT_PUBLIC_DARE_EVENTS_MOCK === "true") return true;
  return window.localStorage.getItem("dare-events-mock") === "true" || new URLSearchParams(window.location.search).get("eventsMock") === "1";
};

export const isFriendCircleEventPreview = () =>
  typeof window !== "undefined" &&
  window.sessionStorage.getItem("dare-events-friend-preview") === "true";

export function mockActivitiesFor(eventId: string, chapter?: string) {
  if (eventId === "mock-complete-showcase") {
    const names: Record<string, string> = { "mock-organiser": "Vignesh", "mock-meera": "Meera", "mock-rahul": "Rahul", "mock-isha": "Isha" };
    const chapterIndexes = { before: 0, during: 0, after: 0 };
    return mockActivities
      .map((item, index) => {
        const chapterKey = item.chapter as keyof typeof showcaseMedia;
        const mediaIndex = chapterIndexes[chapterKey]++;
        const mediaUrl = item.activityKind === "voice"
          ? voice
          : showcaseMedia[chapterKey][mediaIndex % showcaseMedia[chapterKey].length];
        return {
          ...item,
          id: `mock-showcase-${index + 1}`,
          eventId,
          sourceId: `mock-showcase-source-${index + 1}`,
          metadata: {
            ...item.metadata,
            authorName: names[item.actorId || ""] || "Circle friend",
            mediaUrl,
            mediaType: item.activityKind === "voice" ? "audio" : "image",
          },
        };
      })
      .filter((item) => !chapter || chapter === "all" || item.chapter === chapter);
  }
  return mockActivities.filter((item) => item.eventId === eventId && (!chapter || chapter === "all" || item.chapter === chapter));
}
export function mockEvent(eventId: string) { return mockEvents.find((event) => event.id === eventId) || null; }
export function mockRsvp(eventId: string, response: EventRsvp) { return { eventId, response }; }
