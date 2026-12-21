import type { LucideIcon } from "lucide-react";
import {
  Sparkles, Target, MessageSquare, Clock3, ImagePlus, Bell, Heart, Cake,
  MessageCircle, Users, CalendarDays, Layers, Swords, Smile, Moon, Wand2,
} from "lucide-react";

export type CenterTarget = "create" | "dares" | "daily" | "feed" | "main" | "alerts" | "chat" | "birthday" | "circle";

export interface DareCenterChapter {
  id: string;
  category: "Start here" | "Play" | "Connect" | "Discover";
  label: string;
  title: string;
  body: string;
  example: string;
  reply: string;
  accent: string;
  icon: LucideIcon;
  steps: string[];
  note: string;
  cta: string;
  target: CenterTarget;
  preview?: boolean;
}

// Product semantics follow DARE_COMPLETE_PRODUCT_AND_FEATURE_GUIDE_2026-10-29.txt.
// These are illustrative chapters, never simulated live activity or account counts.
export const dareCenterChapters: DareCenterChapter[] = [
  {
    id: "map", category: "Start here", label: "Meet Dare", title: "Your group. More good stories.",
    body: "Small moments. Big group-chat energy.",
    example: "We should do something.", reply: "Okay. Let’s make a plan.",
    accent: "#E799A9", icon: Sparkles,
    steps: ["Share everyday moments in Feed.", "Start a challenge with Create.", "Find your people in Chats and Circle."],
    note: "Open Activity from Feed for requests and updates.", cta: "Find your next move", target: "create",
  },
  {
    id: "dare-loop", category: "Play", label: "Friend Dares", title: "Sing it. Prove it.",
    body: "Dare a friend. They bring the proof.",
    example: "Sing the chorus. All of it.", reply: "Watch me. Proof incoming.",
    accent: "#E799A9", icon: Target,
    steps: ["Create → Give a Dare → Dare a Friend.", "They accept or pass in Activity.", "They submit proof. Dare complete."],
    note: "Accepting starts the timer. Submitted proof needs no extra approval.", cta: "Open your requests", target: "alerts",
  },
  {
    id: "truth", category: "Play", label: "Truths", title: "Who ate my fries?",
    body: "Ask a friend. See who believes the answer.",
    example: "Did you eat my fries?", reply: "Only two. Maybe three.",
    accent: "#EFA7C8", icon: MessageSquare,
    steps: ["Create → Text Based Verdicts → Ask a Truth.", "Pick a friend. Write your question.", "They answer. Friends vote Truth or Lie."],
    note: "They can decline. Answers need no extra approval before voting.", cta: "Explore Play", target: "main",
  },
  {
    id: "play-cards", category: "Play", label: "Six ways to play", title: "Put that hot take on record.",
    body: "Truth. Prediction. Deal. Rumour. Promise. Custom.",
    example: "Rohan will be late. Again.", reply: "Put it in a Prediction.",
    accent: "#B9A7F4", icon: Layers,
    steps: ["Open Create → Text Based Verdicts.", "Pick a card. Write your idea.", "Follow it in Play. Add results when needed."],
    note: "Votes show opinions. Predictions, Promises, Deals and Rumours still need a real outcome.", cta: "Start a card", target: "create",
  },
  {
    id: "community", category: "Play", label: "Community Dares", title: "Same challenge. Whole crew.",
    body: "Show up together. Bring proof each day.",
    example: "One workout every day?", reply: "I’m in. You’re coming too.",
    accent: "#F3D777", icon: Users,
    steps: ["Open Play → Dares → Community.", "Read the rules. Join a batch.", "Submit daily proof in your Challenge Hub."],
    note: "Runs need two people. Sign-up lasts 48 hours. Missing daily proof can eliminate you.", cta: "Browse Dares in Play", target: "main",
  },
  {
    id: "stories", category: "Connect", label: "Stories", title: "The blurry photo stays.",
    body: "Share the moment. Keep the personality.",
    example: "We look ridiculous.", reply: "Exactly. Post it.",
    accent: "#EFA7C8", icon: ImagePlus,
    steps: ["Open Feed → Your Story.", "Pick a photo. Add text or music.", "Choose your audience. Share it."],
    note: "Dedicate it to a friend, or add a two-choice question.", cta: "Open Feed", target: "feed",
  },
  {
    id: "multi-like", category: "Connect", label: "Multilike", title: "The haircut deserves hype.",
    body: "More love. Same post.",
    example: "Fresh cut. Be honest.", reply: "Okay, main character.",
    accent: "#E799A9", icon: Heart,
    steps: ["Find a friend’s post.", "Tap the heart again.", "Open Likes to see the taps."],
    note: "Up to 50 taps each. Feed counts people; Likes shows taps.", cta: "Hype your friends", target: "feed",
  },
  {
    id: "signals", category: "Start here", label: "Activity", title: "Wait. Someone dared you.",
    body: "Catch the update. Make your move.",
    example: "Maya sent you a dare.", reply: "Okay. What’s the challenge?",
    accent: "#65BCEB", icon: Bell,
    steps: ["Open Activity from Feed.", "Choose Social or Play.", "Check Received or Sent. Open an update."],
    note: "Marking an update read does not accept its Dare.", cta: "Open Activity", target: "alerts",
  },
  {
    id: "messaging", category: "Connect", label: "Chats", title: "This is so you.",
    body: "Send the thing only your friend would get.",
    example: "Saw this. Thought of you.", reply: "Why is this so accurate?",
    accent: "#B9A7F4", icon: MessageCircle,
    steps: ["Open Chats. Pick a friend.", "Send a message or photo.", "Share a post. Keep the conversation going."],
    note: "Reply to an exact message to keep the context.", cta: "Open Chats", target: "chat",
  },
  {
    id: "circle", category: "Connect", label: "Your Circle", title: "The usual suspects. All here.",
    body: "One home for your people and plans.",
    example: "Same people. Same table?", reply: "Wouldn’t have it any other way.",
    accent: "#A7EDCE", icon: Users,
    steps: ["Open Circle to find your group.", "Hold a chat message. Tap Make it a thing.", "Turn the joke into a Dare or card."],
    note: "The linked card keeps the original message attached.", cta: "Visit your Circle", target: "circle",
  },
  {
    id: "events", category: "Connect", label: "Events", title: "Make “we should” happen.",
    body: "Give the group plan a time and place.",
    example: "Pizza at mine. Friday, 8?", reply: "I’m bringing the garlic bread.",
    accent: "#F3D777", icon: CalendarDays,
    steps: ["Open Circle → Events.", "Add a time and place.", "Review the invite. Share the plan."],
    note: "Follow Before, During and After for plans and shared moments.", cta: "Find Circle Events", target: "circle",
  },
  {
    id: "daily", category: "Discover", label: "Match Hour", title: "Text someone you miss.",
    body: "A friend and a question get you started.",
    example: "Haven’t talked in ages.", reply: "What’s your latest obsession?",
    accent: "#65BCEB", icon: Clock3,
    steps: ["Open Match Hour.", "Match with a friend. Pick a question.", "Accept to start the chat, or decline."],
    note: "The current room includes a skip-wait option.", cta: "Open Match Hour", target: "daily",
  },
  {
    id: "birthday", category: "Discover", label: "Birthday Room", title: "Bring out the old photos.",
    body: "Their day. Your favourite memories.",
    example: "Remember this birthday haircut?", reply: "I thought we deleted that.",
    accent: "#EFA7C8", icon: Cake,
    steps: ["Open their Birthday Room.", "Leave a wish or an old photo.", "React to the memories friends add."],
    note: "Live on their local birthday. Outside that day, you see a preview.", cta: "Visit Birthday Room", target: "birthday",
  },
  {
    id: "games", category: "Discover", label: "Chat games", title: "Same wavelength? Let’s see.",
    body: "Pick your answers. Compare with a friend.",
    example: "Night drive or movie night?", reply: "You already know my answer.",
    accent: "#24D3E8", icon: Swords,
    steps: ["Open a direct chat → Games.", "Invite your friend. Choose a round.", "Pick your answers. See where you match."],
    note: "Start with This Or That. The invite goes to your chat partner.", cta: "Choose a conversation", target: "chat",
  },
  {
    id: "stickmen", category: "Discover", label: "Living identity", title: "Tiny you. Big personality.",
    body: "Your face. Your moves. Instantly recognisable.",
    example: "That little dancer is you?", reply: "Obviously. Look at the moves.",
    accent: "#F3D777", icon: Smile,
    steps: ["Open your profile’s stickman customization.", "Try accessories and movement.", "Save the look that feels like you."],
    note: "Spot familiar faces in Stories, voting scenes and celebrations.", cta: "See the Story rail", target: "feed",
  },
  {
    id: "darren", category: "Discover", label: "Meet Darren", title: "Someone start the conversation.",
    body: "Darren helps with the opening line.",
    example: "The group chat went quiet.", reply: "Who’s most likely to cancel?",
    accent: "#B9A7F4", icon: Wand2,
    steps: ["Open Chats. Find Darren.", "Send a message. Try a prompt.", "Choose whether to turn suggestions into activities."],
    note: "Circle suggestions need owner settings and member opt-ins. Nothing starts automatically.", cta: "Find Darren in Chats", target: "chat",
  },
  {
    id: "my-day", category: "Discover", label: "My day", title: "Long day. Small hello.",
    body: "Try a little evening check-in.",
    example: "My brain has too many tabs.", reply: "Could use a good conversation.",
    accent: "#B9A7F4", icon: Moon, preview: true,
    steps: ["Open Chats → My day preview.", "Pick a feeling. Write a little update.", "Preview it. Edit it. Try the audience options."],
    note: "Preview only. Nothing gets posted. Drafts disappear when you reload.", cta: "Explore Chats", target: "chat",
  },
];
