import { useActivityStore } from "@/stores/useActivityStore";
import { apiFetch } from "@/lib/apiClient";

jest.mock("@/lib/apiClient", () => ({ apiFetch: jest.fn() }));
const mockedFetch = apiFetch as jest.MockedFunction<typeof apiFetch>;

describe("useActivityStore", () => {
  beforeEach(() => {
    useActivityStore.getState().clear();
    mockedFetch.mockReset();
  });

  it("keeps Activity cached per user and Circle, rather than leaking a previous Circle", async () => {
    mockedFetch
      .mockResolvedValueOnce({ ok: true, data: { items: [{ id: "a", key: "alert:a", type: "EVENT_INVITATION", message: "Plan", createdAt: "2026-01-01T00:00:00.000Z", unread: true, metadata: {} }], unreadCount: 1, hasMore: false } })
      .mockResolvedValueOnce({ ok: true, data: { items: [], unreadCount: 0, hasMore: false } });
    await useActivityStore.getState().load("user-1", "circle-a");
    expect(useActivityStore.getState().social.items).toHaveLength(1);

    mockedFetch
      .mockResolvedValueOnce({ ok: true, data: { items: [], unreadCount: 0, hasMore: false } })
      .mockResolvedValueOnce({ ok: true, data: { items: [], unreadCount: 0, hasMore: false } });
    await useActivityStore.getState().load("user-1", "circle-b");
    expect(useActivityStore.getState().scope).toBe("user-1:circle-b");
    expect(useActivityStore.getState().social.items).toHaveLength(0);
  });

  it("marks Play read without changing the underlying task lifecycle", async () => {
    mockedFetch
      .mockResolvedValueOnce({ ok: true, data: { items: [], unreadCount: 0, hasMore: false } })
      .mockResolvedValueOnce({ ok: true, data: { items: [{ key: "dare:11111111-1111-4111-8111-111111111111", kind: "dare", interactionId: "11111111-1111-4111-8111-111111111111", direction: "received", status: "needs_you", title: "Dance", updatedAt: "2026-01-01T00:00:00.000Z", unread: true }], unreadCount: 1, hasMore: false } })
      .mockResolvedValueOnce({ ok: true, data: { items: [], unreadCount: 0, hasMore: false } });
    await useActivityStore.getState().load("user-1", "circle-a");
    await useActivityStore.getState().markRead("play", ["dare:11111111-1111-4111-8111-111111111111"]);
    const item = useActivityStore.getState().play.items[0];
    expect(item.unread).toBe(false);
    expect(item.status).toBe("needs_you");
  });
});
