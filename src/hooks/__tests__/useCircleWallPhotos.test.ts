import { act, renderHook, waitFor } from "@testing-library/react";
import { useCircleWallPhotos } from "../useCircleWallPhotos";
import { circleChatService } from "@/middleware/services/circle-chat.service";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

jest.mock("@/middleware/services/circle-chat.service", () => ({
  WALL_PHOTO_MESSAGE: "Added to Circle Wall",
  circleChatService: { wallPhotos: jest.fn(), uploadImage: jest.fn(), send: jest.fn() },
}));
jest.mock("@/lib/supabase/client", () => ({ getSupabaseBrowserClient: jest.fn() }));

const photo = { id: "photo", authorId: "a", url: "private-photo", createdAt: "2026-01-01" };
const file = new File(["image"], "night.jpg", { type: "image/jpeg" });

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(circleChatService.wallPhotos).mockResolvedValue({ photos: [], next: null });
});

test("leaving the live wall fences an outstanding read and forbids preview writes", async () => {
  let finish!: (value: { photos: typeof photo[]; next: null }) => void;
  jest.mocked(circleChatService.wallPhotos).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  const { result, rerender } = renderHook(({ circle }: { circle: string | null }) => useCircleWallPhotos(circle, "u"), {
    initialProps: { circle: "first" } as { circle: string | null },
  });
  rerender({ circle: null });
  await act(async () => { finish({ photos: [photo], next: null }); });
  expect(result.current.photos).toEqual([]);
  await expect(result.current.addPhoto(file)).rejects.toThrow("Choose a Circle");
  expect(circleChatService.wallPhotos).toHaveBeenCalledTimes(1);
  expect(circleChatService.uploadImage).not.toHaveBeenCalled();
});

test("a retried publication uses the same uploaded image and message ID", async () => {
  jest.mocked(circleChatService.uploadImage).mockResolvedValue("c/u/wall/image.jpg");
  jest.mocked(circleChatService.send).mockRejectedValueOnce(new Error("Lost response"));
  const { result } = renderHook(() => useCircleWallPhotos("c", "u"));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => { await expect(result.current.addPhoto(file)).rejects.toThrow("Lost response"); });
  await act(async () => { await result.current.addPhoto(file); });
  expect(circleChatService.uploadImage).toHaveBeenCalledTimes(1);
  expect(circleChatService.uploadImage).toHaveBeenCalledWith("c", "u", file, "wall");
  const calls = jest.mocked(circleChatService.send).mock.calls;
  expect(calls[0]).toEqual([expect.any(String), "c", "Added to Circle Wall", { imagePath: "c/u/wall/image.jpg" }]);
  expect(calls[1]).toEqual(calls[0]);
});

test("leaving after a lost publish response never deletes a potentially committed photo", async () => {
  jest.mocked(circleChatService.uploadImage).mockResolvedValue("c/u/wall/image.jpg");
  jest.mocked(circleChatService.send).mockRejectedValueOnce(new Error("Lost response"));
  const { result, unmount } = renderHook(() => useCircleWallPhotos("c", "u"));
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => { await expect(result.current.addPhoto(file)).rejects.toThrow("Lost response"); });
  unmount();
  expect(getSupabaseBrowserClient).not.toHaveBeenCalled();
});

test("an old pagination cursor cannot overtake a refresh", async () => {
  jest.mocked(circleChatService.wallPhotos).mockResolvedValueOnce({ photos: [photo], next: 123 });
  const { result } = renderHook(() => useCircleWallPhotos("c", "u"));
  await waitFor(() => expect(result.current.hasMore).toBe(true));
  let finish!: (value: { photos: typeof photo[]; next: null }) => void;
  jest.mocked(circleChatService.wallPhotos).mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
  await act(async () => { result.current.reload(); await result.current.loadMore(); });
  expect(circleChatService.wallPhotos).toHaveBeenCalledTimes(2);
  await act(async () => { finish({ photos: [], next: null }); });
  expect(result.current.photos).toEqual([]);
});
