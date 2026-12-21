export type PreviewActivity = {
  id: string;
  kind: string;
  title: string;
  highlight?: string;
  displayStatus?: string;
  calendarMeta?: string;
  calendarLabel?: string;
  calendarDate?: Date;
  status: string;
  creator: string;
  target?: string;
  participants?: string[];
  about?: string;
  timing?: string;
  next: string;
  event?: string;
  image: string;
};

const dateIn = (days: number) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
};
const shortDate = (date: Date) => new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(date);
const date = { dare: dateIn(1), placement: dateIn(7), resort: dateIn(4), music: dateIn(3), birthday: dateIn(5), goa: dateIn(25) };

export const previewActivities: PreviewActivity[] = [
  { id: "dare", kind: "Dare", title: "Convince a stranger you're famous", calendarLabel: "Famous dare due", calendarDate: date.dare, status: "Pending", creator: "Mira", target: "Karthik", timing: `Due ${shortDate(date.dare)}`, next: "Karthik can share his proof", image: "/images/friend-circle-previews/arjun.webp" },
  { id: "placement", kind: "Prediction", title: "Ananya gets placed first", calendarLabel: "Placement result", calendarDate: date.placement, status: "Awaiting result", creator: "Rahul", participants: ["Mira", "Shravan", "Ananya", "Karthik"], about: "Ananya", timing: `Resolves ${shortDate(date.placement)}`, next: "Reveal the result after placement news", event: "Ananya's placement interview", image: "/images/friend-circle-previews/collection-predictions.webp" },
  { id: "resort", kind: "Deal", title: "Book the Pondicherry stay", calendarLabel: "Pondy decision", calendarDate: date.resort, status: "Decision needed", creator: "Rahul", participants: ["Mira", "Karthik", "Shravan"], timing: `Decide by ${shortDate(date.resort)}`, next: "The group can decide on the stay", event: "Pondicherry weekend", image: "/images/friend-circle-previews/upcoming-rooftop.webp" },
  { id: "music", kind: "Prediction", title: "Shravan will play our song tonight", highlight: "our song", displayStatus: "Open", calendarMeta: "Mira predicted · Resolves after the gig", calendarLabel: "Gig prediction", calendarDate: date.music, status: "Active", creator: "Mira", about: "Shravan", timing: `Resolves ${shortDate(date.music)}`, next: "Make your prediction before the show", event: "Shravan's college gig", image: "/images/friend-circle-previews/college-gig-friends.png" },
  { id: "birthday", kind: "Game", title: "Keep Rahul's birthday surprise secret", calendarLabel: "Birthday surprise", calendarDate: date.birthday, status: "Due soon", creator: "Ananya", participants: ["Mira", "Karthik", "Shravan"], about: "Rahul", timing: `Starts ${shortDate(date.birthday)}`, next: "Add a surprise idea", event: "Rahul's birthday", image: "/images/events/during-cake.jpg" },
  { id: "jail", kind: "Friendship Jail", title: "Who leaked the surprise?", status: "Decision needed", creator: "Karthik", participants: ["Mira", "Rahul", "Ananya"], timing: "Vote open", next: "Cast a friendly vote", image: "/images/friend-circle-previews/happening-game-night.webp" },
  { id: "goa", kind: "Prediction", title: "The Goa trip actually happens", calendarLabel: "Goa prediction", calendarDate: date.goa, status: "Active", creator: "Shravan", participants: ["Rahul", "Mira"], timing: `Resolves ${shortDate(date.goa)}`, next: "Make your prediction", event: "Goa trip", image: "/images/friend-circle-previews/memory-rooftop.webp" },
];

export function activityInvolvement(activity: PreviewActivity) {
  if (activity.kind === "Dare") return `${activity.creator} dared ${activity.target}`;
  if (activity.kind === "Prediction") return `${activity.creator} predicted${activity.about ? ` about ${activity.about}` : ""}`;
  if (activity.kind === "Truth") return `${activity.creator} asked ${activity.target}`;
  if (activity.kind === "Deal") return `${activity.creator} proposed to the group`;
  if (activity.kind === "Game") return `${activity.creator} started for ${activity.about}`;
  return `${activity.creator} started the vote`;
}
