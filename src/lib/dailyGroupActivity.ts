export type DailyGroupActivity = {
  id: string;
  dateKey: string;
  category: string;
  prompt: string;
  action: string;
  kind: "prediction" | "photo" | "debate" | "deal" | "question" | "throwback";
};

const activities: Omit<DailyGroupActivity, "id" | "dateKey">[] = [
  { category: "TODAY'S PREDICTION", prompt: "Who will become a millionaire first in this group?", action: "Make your call", kind: "prediction" },
  { category: "TODAY'S PHOTO ACTIVITY", prompt: "Show the crew where you are right now.", action: "Share a photo", kind: "photo" },
  { category: "TODAY'S GROUP DEBATE", prompt: "Who would survive the longest without their phone?", action: "Join the debate", kind: "debate" },
  { category: "TODAY'S DEAL", prompt: "Whoever wakes up last tomorrow owes the crew chai.", action: "Take the challenge", kind: "deal" },
  { category: "TODAY'S GROUP QUESTION", prompt: "What will this group still be arguing about when we're 60?", action: "Tell the crew", kind: "question" },
  { category: "TODAY'S THROWBACK", prompt: "Share the most ridiculous photo from your school days.", action: "Find the photo", kind: "throwback" },
  { category: "TODAY'S PREDICTION", prompt: "Who is most likely to cancel the next trip?", action: "Make your call", kind: "prediction" },
  { category: "TODAY'S GROUP DEBATE", prompt: "Which city wins a weekend with this crew?", action: "Pick a side", kind: "debate" },
];

export function getDailyGroupActivity(circleId: string, date = new Date()): DailyGroupActivity {
  const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const day = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000);
  const circleOffset = Array.from(circleId).reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) % activities.length;
  const activity = activities[(day + circleOffset) % activities.length];
  return { ...activity, id: `daily:${circleId}:${dateKey}`, dateKey };
}
