import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CircleEventsExperience } from "../CircleEventsExperience";
import { circleEventsService } from "@/middleware/services/circle-events.service";
import type { Circle } from "@/middleware/services/circles.service";
import { mapCircleEvent } from "@/backend/types/circleEvents";
import { uploadEventMedia } from "@/lib/eventMedia";
import { useState } from "react";
import { FriendCircleScreen } from "@/components/screens/FriendCircleScreen";
import { circlesService } from "@/middleware/services/circles.service";

jest.mock("@/middleware/services/circles.service", () => ({ circlesService: { memories: jest.fn().mockResolvedValue([]), events: jest.fn() } }));
jest.mock("@/middleware/services/circle-events.service", () => ({ circleEventsService: { list: jest.fn(), create: jest.fn(), get: jest.fn() } }));
jest.mock("@/lib/eventMedia", () => ({ uploadEventMedia: jest.fn(), createEventMediaPreview: jest.fn() }));
jest.mock("@/lib/eventMocks", () => ({ isEventMockMode: () => false }));
jest.mock("../EventAfterExperience", () => ({ EventAfterExperience: () => null }));
jest.mock("@/stores/useAuthStore-v2", () => ({ useAuthStore: () => ({ user: { id: "user-1", displayName: "You" } }) }));
jest.mock("@/stores/useCirclesStore", () => ({ useCirclesStore: Object.assign(
  (selector: (state: { showPicker: () => void; activeId: string; circles: Circle[] }) => unknown) => selector({ showPicker: jest.fn(), activeId: "circle-1", circles: [circle] }),
  { getState: () => ({ activeId: "circle-1", circles: [circle] }) },
) }));
jest.mock("@/components/ui/Avatar", () => ({ Avatar: () => null }));

const circle: Circle = { id: "circle-1", name: "Friends", ownerId: "user-1", avatar: "", chatEpoch: "1", darrenEnabled: false, invitePermission: "members", createdAt: "", members: [] };
const created = mapCircleEvent({ id: "event-1", circle_id: circle.id, creator_id: "user-1", name: "Night out", starts_at: "2099-10-20T20:00:00Z", ends_at: null, schedule_revision: 1 });

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", { writable: true, value: jest.fn().mockImplementation((query: string) => ({
    matches: false, media: query, onchange: null, addListener: jest.fn(), removeListener: jest.fn(),
    addEventListener: jest.fn(), removeEventListener: jest.fn(), dispatchEvent: jest.fn(),
  })) });
  jest.clearAllMocks();
  jest.mocked(circlesService.memories).mockResolvedValue([]);
  jest.mocked(circleEventsService.list).mockResolvedValue([created]);
  jest.mocked(circleEventsService.create).mockResolvedValue(created);
  jest.mocked(circleEventsService.get).mockResolvedValue({ event: created, activities: [], history: [], attendance: [] });
});

async function fillForm() {
  render(<CircleEventsExperience circle={circle} userId="user-1" onBack={() => undefined} />);
  await waitFor(() => expect(circleEventsService.list).toHaveBeenCalled());
  fireEvent.click(screen.getAllByRole("button", { name: "Create Event" })[0]);
  fireEvent.change(screen.getByLabelText("Event name"), { target: { value: "Night out" } });
  fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2099-10-20" } });
  fireEvent.change(screen.getByLabelText("Start time"), { target: { value: "20:00" } });
}

test("organizer wrap-up appears only in After while chapter actions stay relevant", async () => {
  const event = { ...created, organizerId: "user-1" };
  jest.mocked(circleEventsService.get).mockResolvedValue({ event, activities: [], history: [], attendance: [] });
  render(<CircleEventsExperience circle={circle} userId="user-1" initialEventId={event.id} onBack={() => undefined} />);
  await screen.findByRole("button", { name: "Start the fun" });
  expect(screen.queryByRole("button", { name: "Wrap up Event" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "during" }));
  await screen.findByRole("button", { name: "Keep the party going" });
  expect(screen.queryByRole("button", { name: "Wrap up Event" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "after" }));
  expect(await screen.findByRole("button", { name: "Wrap up Event" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Keep the memories" })).not.toBeInTheDocument();
});

test("invalid end time stays editable and an explicit next-day end can be created", async () => {
  await fillForm();
  fireEvent.change(screen.getByLabelText("End time"), { target: { value: "01:00" } });
  fireEvent.click(screen.getByRole("button", { name: "Review Event" }));
  expect(screen.getByRole("alert")).toHaveTextContent("End time must be after the start");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(circleEventsService.create).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("End date"), { target: { value: "2099-10-21" } });
  fireEvent.click(screen.getByRole("button", { name: "Review Event" }));
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Create Event" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(circleEventsService.create).toHaveBeenCalledTimes(1);
  expect(circleEventsService.create).toHaveBeenCalledWith(expect.objectContaining({
    startsAt: new Date("2099-10-20T20:00").toISOString(),
    endsAt: new Date("2099-10-21T01:00").toISOString(),
  }));
  expect(screen.getByRole("heading", { name: "Night out" })).toBeInTheDocument();
  for (const chapter of ["before", "during", "after"]) expect(screen.getByRole("button", { name: chapter })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Create an Event" })).not.toBeInTheDocument();
});

function CircleNavigation() {
  const [route, setRoute] = useState<{ eventId?: string } | null>(null);
  return route
    ? <CircleEventsExperience circle={circle} userId="user-1" initialEventId={route.eventId} onBack={() => setRoute(null)} />
    : <FriendCircleScreen onNavigateToEvents={(eventId) => setRoute({ eventId })} />;
}

test("a created Event card on Circle opens that Event's chapters", async () => {
  jest.mocked(circleEventsService.list).mockResolvedValue([created]);
  render(<CircleNavigation />);
  fireEvent.click(await screen.findByRole("button", { name: /^Night out Upcoming/ }));
  expect(await screen.findByRole("heading", { name: "Night out", level: 1 })).toBeInTheDocument();
  for (const chapter of ["before", "during", "after"]) expect(screen.getByRole("button", { name: chapter })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create Event" })).not.toBeInTheDocument();
});

test("Circle card opens its Event even when the memories query fails and the list omits it", async () => {
  jest.mocked(circlesService.memories).mockRejectedValue(new Error("column posts.content does not exist"));
  jest.mocked(circleEventsService.list).mockResolvedValueOnce([created]).mockResolvedValue([]);
  render(<CircleNavigation />);
  fireEvent.click(await screen.findByRole("button", { name: /^Night out Upcoming/ }));
  expect(await screen.findByRole("heading", { name: "Night out", level: 1 })).toBeInTheDocument();
  expect(circleEventsService.get).toHaveBeenCalledWith(created.id, undefined, circle.id);
  expect(screen.getByRole("button", { name: "before" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create Event" })).not.toBeInTheDocument();
});

test("a pending memory request does not delay the selected Event", async () => {
  jest.mocked(circlesService.memories).mockImplementation(() => new Promise(() => undefined));
  render(<CircleNavigation />);
  fireEvent.click(await screen.findByRole("button", { name: /^Night out Upcoming/ }));
  expect(await screen.findByRole("heading", { name: "Night out", level: 1 })).toBeInTheDocument();
});

test("a failed Event route shows a retry instead of the create screen", async () => {
  jest.mocked(circleEventsService.get).mockRejectedValueOnce(new Error("Event unavailable"));
  render(<CircleNavigation />);
  fireEvent.click(await screen.findByRole("button", { name: /^Night out Upcoming/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Event unavailable");
  expect(screen.queryByRole("button", { name: "Create Event" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Night out", level: 1 })).toBeInTheDocument();
});

test("See all on Circle opens the Event list without selecting an Event", async () => {
  jest.mocked(circleEventsService.list).mockResolvedValue([created]);
  render(<CircleNavigation />);
  await screen.findByRole("button", { name: /^Night out Upcoming/ });
  fireEvent.click(screen.getByRole("button", { name: "See all Events" }));
  expect(await screen.findByRole("heading", { name: "Events", level: 1 })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "before" })).not.toBeInTheDocument();
  expect(circleEventsService.get).not.toHaveBeenCalled();
});

test("request failure is visible in review, clears Creating, and permits retry", async () => {
  jest.mocked(circleEventsService.create).mockRejectedValueOnce(new Error("Event creation timed out. Check Events before trying again."));
  await fillForm();
  fireEvent.click(screen.getByRole("button", { name: "Review Event" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.click(dialog.getByRole("button", { name: "Create Event" }));
  expect(await dialog.findByRole("alert")).toHaveTextContent("Event creation timed out");
  expect(dialog.getByRole("button", { name: "Create Event" })).toBeEnabled();
  fireEvent.click(dialog.getByRole("button", { name: "Create Event" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(circleEventsService.create).toHaveBeenCalledTimes(2);
});

test("past starts are rejected before review", async () => {
  await fillForm();
  fireEvent.change(screen.getByLabelText("Start date"), { target: { value: "2000-01-01" } });
  fireEvent.click(screen.getByRole("button", { name: "Review Event" }));
  expect(screen.getByRole("alert")).toHaveTextContent("in the future");
  expect(circleEventsService.create).not.toHaveBeenCalled();
});

test("a stalled cover upload clears Creating without submitting the Event", async () => {
  URL.createObjectURL = jest.fn(() => "blob:cover");
  URL.revokeObjectURL = jest.fn();
  jest.mocked(uploadEventMedia).mockImplementation(() => new Promise(() => undefined));
  await fillForm();
  fireEvent.change(screen.getByLabelText(/Upload cover/), { target: { files: [new File(["image"], "cover.png", { type: "image/png" })] } });
  fireEvent.click(screen.getByRole("button", { name: "Review Event" }));
  const dialog = within(screen.getByRole("dialog"));
  jest.useFakeTimers();
  try {
    fireEvent.click(dialog.getByRole("button", { name: "Create Event" }));
    await act(async () => { await jest.advanceTimersByTimeAsync(60_000); });
    expect(dialog.getByRole("alert")).toHaveTextContent("Cover upload timed out");
    expect(dialog.getByRole("button", { name: "Create Event" })).toBeEnabled();
    expect(circleEventsService.create).not.toHaveBeenCalled();
  } finally { jest.useRealTimers(); }
});
