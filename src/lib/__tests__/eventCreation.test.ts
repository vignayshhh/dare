import { validateEventSchedule } from "../eventCreation";
import { circleEventsService } from "@/middleware/services/circle-events.service";
import { apiFetch } from "@/lib/apiClient";

jest.mock("@/lib/apiClient", () => ({ apiFetch: jest.fn() }));
jest.mock("@/lib/eventMocks", () => ({ isEventMockMode: () => false }));

test("schedule validation rejects invalid and equal times", () => {
  expect(validateEventSchedule("invalid")).toContain("valid Event date");
  expect(validateEventSchedule("2099-01-01T12:00", "invalid")).toContain("valid end date");
  expect(validateEventSchedule("2099-01-01T12:00", "2099-01-01T12:00")).toContain("after the start");
  expect(validateEventSchedule("2099-01-01T12:00", null)).toBeNull();
});

test("a stalled create request times out and aborts the fetch", async () => {
  jest.useFakeTimers();
  try {
    jest.mocked(apiFetch).mockImplementation(() => new Promise(() => undefined));
    const promise = circleEventsService.create({ circleId: "circle-1", name: "Party", startsAt: "2099-01-01T12:00:00Z" });
    const assertion = expect(promise).rejects.toThrow("Check Events before trying again");
    await jest.advanceTimersByTimeAsync(30_000);
    await assertion;
    expect(jest.mocked(apiFetch).mock.calls.at(-1)?.[1]?.signal?.aborted).toBe(true);
  } finally { jest.useRealTimers(); }
});
