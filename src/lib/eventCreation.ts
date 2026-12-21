export function validateEventSchedule(startsAt: string, endsAt?: string | null, now = Date.now()): string | null {
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start)) return "Choose a valid Event date and start time.";
  if (start <= now) return "Choose a start date and time in the future.";
  if (endsAt) {
    const end = Date.parse(endsAt);
    if (!Number.isFinite(end)) return "Choose a valid end date and time.";
    if (end <= start) return "End time must be after the start. For an overnight Event, choose a later end date.";
  }
  return null;
}

export function eventCreationError(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/API 429/.test(message)) return "Too many attempts. Please wait a few minutes before trying again.";
  if (/API 401|Not signed in/.test(message)) return "Please sign in again to create your Event.";
  if (/API 400/.test(message)) {
    try {
      const detail = JSON.parse(message.slice(message.indexOf(": ") + 2));
      if (typeof detail.error === "string") return detail.error === "invalid_event" ? "Check the Event name, date, and time." : detail.error;
    } catch { /* Fall back to the original message. */ }
  }
  if (/API 5\d\d/.test(message)) return "Could not create this Event. Please try again shortly.";
  return message || "Could not create this Event. Please try again.";
}
