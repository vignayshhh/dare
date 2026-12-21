import type { IdentityEntry } from "@/hooks/useGroupIdentity";
import type { Circle } from "@/middleware/services/circles.service";

const portraits = "/images/friend-circle-previews";
const moments = "/images/moments-previews";
const wall = "/images/circle-wall";
const mira = "sample-mira", arjun = "sample-arjun", rohan = "sample-rohan", tara = "sample-tara";

export const identityPreviewCircle: Pick<Circle, "name" | "avatar" | "members" | "createdAt"> = {
  name: "Last Bench Club",
  createdAt: "2021-08-20T12:00:00Z",
  avatar: `${wall}/chai-toast.webp`,
  members: [
    { id: mira, name: "Mira", avatar: `${portraits}/mira.webp` },
    { id: arjun, name: "Arjun", avatar: `${portraits}/arjun.webp` },
    { id: rohan, name: "Rohan", avatar: `${portraits}/rohan.webp` },
    { id: tara, name: "Tara", avatar: `${portraits}/tara.webp` },
  ],
};

// This fictional Circle is supplied exclusively to the editable Showcase preview.
function sample(id: string, kind: IdentityEntry["kind"], title: string, authorId: string, date: string, fields: Partial<IdentityEntry> = {}): IdentityEntry {
  return {
    id, kind, title, authorId, date, createdAt: `${date}T12:00:00Z`,
    description: "", frequency: "", parentId: "", status: "active",
    mediaType: fields.mediaUrl ? "image" : "", mediaUrl: "", votes: [], ...fields,
  };
}

export const identityPreviewEntries: IdentityEntry[] = [
  sample("book-cover", "profile", "Four friends. One permanently reserved table.", mira, "2021-08-20", {
    description: "We met over a borrowed charger on the last bench. By Friday we had a chai order, a terrible group name, and a seat saved for whoever arrived last.\n\nWe live in different neighbourhoods now. Rohan still brings a speaker everywhere, Tara photographs the food before anyone gets a bite, and when someone texts “table?” the other three know exactly where to go.",
    mediaUrl: `${portraits}/circle-cover.webp`,
  }),
  sample("vibe-chai", "vibe", "Chai first", mira, "2025-02-01", { votes: [mira, arjun, tara] }),
  sample("vibe-night", "vibe", "Night owls", rohan, "2025-02-02", { votes: [rohan, tara] }),
  sample("vibe-hungry", "vibe", "Always hungry", tara, "2025-02-03", { votes: [tara, arjun] }),
  sample("vibe-chaos", "vibe", "Lovingly chaotic", arjun, "2025-02-04", { votes: [arjun] }),
  sample("rule-seat", "rule", "Save a seat for the late one.", mira, "2021-08-21", { description: "Even when the late one is Arjun. Again." }),
  sample("rule-private", "rule", "Ask before a photo leaves the Circle.", tara, "2021-08-23"),
  sample("rule-cake", "rule", "The birthday person never pays for cake.", rohan, "2022-04-07"),
  sample("rule-home", "rule", "Text when you get home.", arjun, "2022-05-11", { description: "A single house emoji counts." }),
  sample("first-bench", "origin", "One socket, two dead phones", mira, "2021-08-02", { description: "Mira and Arjun shared the only working plug at the back of their first lecture." }),
  sample("first-chai", "origin", "Four cups at the canteen", tara, "2021-08-06", { description: "Rohan followed Arjun out for chai. Tara took the spare stool. Nobody went back for the next class.", mediaUrl: `${wall}/chai-toast.webp` }),
  sample("first-chat", "origin", "The chat finally got a name", arjun, "2021-08-20", { description: "Our timetable group became Last Bench Club. This is the date we still celebrate." }),
  sample("new-city", "milestone", "Same table, new city", tara, "2024-12-14", { description: "Our first reunion after graduation. Four trains arrived within an hour of each other.", mediaUrl: `${portraits}/memory-rooftop-v2.webp` }),
  sample("street-trail", "milestone", "First food crawl with all four of us", arjun, "2025-10-18", { description: "Tara picked six stalls. We made it through five and saved the sixth for next time.", mediaUrl: `${moments}/street-food-walk.webp` }),
  sample("five-years", "milestone", "Five years at the same table", mira, "2026-08-20", { description: "We booked the rooftop and ordered the original four cups of chai.", mediaUrl: `${portraits}/memory-afterhours-v2.webp`, votes: [tara, rohan] }),
  sample("dream-gig", "bucket", "Catch a gig in another city", rohan, "2026-10-16", { description: "One train, four tickets. Whoever finds the gig gets first pick of the seats.", votes: [rohan, mira, arjun] }),
  sample("dream-menu", "bucket", "Cook all four family recipes", tara, "2026-11-02", { description: "Everyone brings a recipe and the family member on video call who knows how to fix it.", votes: [tara, mira] }),
  sample("dream-photo", "bucket", "Recreate our old rooftop photo", arjun, "2026-11-14", { status: "completed", description: "Different haircuts, exactly the same places around the table.", mediaUrl: `${moments}/rooftop-selfie.webp`, votes: [arjun, rohan, tara] }),
  sample("chai-ritual", "tradition", "Friday, one last chai", mira, "2021-08-27", { frequency: "Every Friday", description: "Meet after the last shift. Whoever arrives first orders for everyone.", mediaUrl: `${moments}/late-night-chai.webp` }),
  sample("chai-nov", "occurrence", "Chai after the rain", mira, "2026-11-06", { parentId: "chai-ritual", description: "We squeezed under one awning until the rain stopped." }),
  sample("chai-oct", "occurrence", "The usual four cups", tara, "2026-10-30", { parentId: "chai-ritual", description: "Rohan finally guessed everyone's order right.", mediaUrl: `${wall}/chai-toast.webp` }),
  sample("game-night", "tradition", "Sunday rematch", arjun, "2024-09-08", { frequency: "First Sunday each month", description: "Last month's loser picks the game. Phones go in the snack bowl.", mediaUrl: `${moments}/game-night.webp` }),
  sample("game-nov", "occurrence", "Tara took the crown", arjun, "2026-11-01", { parentId: "game-night", description: "Three rounds and a very disputed tiebreaker." }),
  sample("spoon-lore", "lore", "The spoon solo", rohan, "2026-11-14", { description: "The speaker died halfway through the chorus. Arjun grabbed a dessert spoon and somehow got the entire table singing. The spoon gets a seat in every karaoke photo now.", mediaUrl: `${wall}/spoon-karaoke.webp`, votes: [mira, rohan, tara] }),
];
