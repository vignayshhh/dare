// Temporary local design fixtures. These never enter the content store or API.
// Remove this import in MainScreen to remove the complete preview deck.
import { groupChatPlayCards } from "@/lib/groupChatShowcase";
const previewAvatars: Record<string, string> = {
  Arjun: "/images/feed-avatars/arjun.webp",
  Dev: "/images/feed-avatars/dev.webp",
  Isha: "/images/feed-avatars/isha.webp",
  Kabir: "/images/feed-avatars/kabir.webp",
  Leo: "/images/feed-avatars/leo.webp",
  Maya: "/images/feed-avatars/maya.webp",
  Mira: "/images/friend-circle-previews/mira.webp",
  Priya: "/images/feed-avatars/priya.webp",
  Riya: "/images/feed-avatars/riya.webp",
};

const previewDares = [
  {
    id: "arjun-ex-photos",
    challenger: "Maya",
    receiver: "Arjun",
    source: "Arjun still has the whole photo archive. We need an intervention.",
    description: "Arjun, delete all your ex's photos and her contact number.",
    alt: "Arjun quietly sorting through his phone while a friend sits beside him",
  },
  {
    id: "rahul-school-dp",
    challenger: "Priya",
    receiver: "Rahul",
    source: "Rahul's 10th standard photo is still in the group. DP challenge?",
    description: "Rahul, put your 10th standard hairstyle photo as your WhatsApp DP for 24 hours.",
    alt: "Rahul holding his old school hairstyle photo beside his phone with a shy smile",
  },
  {
    id: "priya-voice-note",
    challenger: "Riya",
    receiver: "Priya",
    source: "Priya rated everyone's crushes again. Time for her own confession.",
    description: "Priya, send a voice note admitting that you have the worst taste in guys in this entire group.",
    alt: "Priya recording a voice note as her friends watch with restrained smiles",
  },
  {
    id: "karthik-gym-silence",
    challenger: "Dev",
    receiver: "Karthik",
    source: "Karthik has said 'protein' four times today. Can he stop for a day?",
    description: "Karthik, go one full day without mentioning your gym, protein intake or how much you lifted.",
    alt: "Karthik holding back gym talk at a cafe table with friends",
  },
  {
    id: "aditya-coffee",
    challenger: "Mira",
    receiver: "Aditya",
    source: "Aditya has been saying he'll ask them out since last month.",
    description: "Aditya, ask your crush out for coffee before Sunday.",
    alt: "Aditya looking hopefully at his phone over coffee with a friend",
  },
  {
    id: "sneha-reel",
    challenger: "Kabir",
    receiver: "Sneha",
    source: groupChatPlayCards.dare.sourceText,
    description: "Sneha, recreate your most embarrassing Instagram reel from 2020 and post it in this group.",
    alt: "Sneha recreating an old reel while a friend films her in the living room",
  },
  {
    id: "varun-biryani",
    challenger: "Isha",
    receiver: "Varun",
    source: "Varun lost the last bet. Biryani for the whole gang?",
    description: "Varun, take everyone out for biryani this weekend.",
    alt: "Varun sharing a large pot of biryani with his friends at a restaurant",
  },
  {
    id: "akash-bio",
    challenger: "Leo",
    receiver: "Akash",
    source: "Akash said his bio is untouchable. Cute.",
    description: "Akash, let the group decide your Instagram bio for the next 48 hours.",
    alt: "Akash and friends looking at his phone as they choose a new bio",
  },
  {
    id: "divya-five-minutes",
    challenger: "Maya",
    receiver: "Divya",
    source: "Divya said '5 mins' forty minutes ago. Again.",
    description: "Divya, send a voice note apologising to everyone for saying \"5 mins, I'm coming\" when you haven't even started getting ready.",
    alt: "Divya recording a voice note in front of her mirror while getting ready",
  },
  {
    id: "vikram-no-reels",
    challenger: "Arjun",
    receiver: "Vikram",
    source: "Vikram sent seventeen reels before breakfast. Enough.",
    description: "Vikram, don't send a single reel to this group for 24 hours.",
    alt: "Vikram putting his phone face down while friends watch",
  },
] as const;

const previewVideoIds = new Set(["aditya-coffee", "varun-biryani", "divya-five-minutes"]);
const orderedPreviewDares = [
  ...previewDares.filter((dare) => previewVideoIds.has(dare.id)),
  ...previewDares.filter((dare) => !previewVideoIds.has(dare.id)),
];

export const DARE_PREVIEW_POSTS = orderedPreviewDares.map((dare, index) => ({
  id: `local-dare-preview-${dare.id}`,
  preview: true,
  challenger: { nickname: dare.challenger, avatar: previewAvatars[dare.challenger] || "" },
  receiver: { nickname: dare.receiver, avatar: `/images/dare-previews/${dare.id}.webp` },
  previewSourceMessage: dare.source,
  description: dare.description,
  proof: {
    type: previewVideoIds.has(dare.id) ? "video" as const : "image" as const,
    url: previewVideoIds.has(dare.id) ? `/videos/dare-previews/${dare.id}.mp4` : `/images/dare-previews/${dare.id}.webp`,
    thumbnail: `/images/dare-previews/${dare.id}.webp`,
    alt: dare.alt,
  },
  state: "ACCEPTED_REAL" as const,
  createdAt: `2026-12-11T10:${String(10 - index).padStart(2, "0")}:00.000Z`,
}));
