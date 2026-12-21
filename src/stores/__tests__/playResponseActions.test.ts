import { playResponseActions } from "../playResponseActions";
import { dareService } from "@/middleware/services/service-factory";
import { uploadOptimizedMedia } from "@/utils/mediaUpload";

jest.mock("@/middleware/services/service-factory", () => ({ dareService: { getDareById: jest.fn(), acceptDare: jest.fn(), chickenOut: jest.fn(), submitProof: jest.fn() } }));
jest.mock("@/utils/mediaUpload", () => ({ uploadOptimizedMedia: jest.fn() }));
beforeEach(() => jest.resetAllMocks());

test("failed acceptance never reports success", async () => {
  jest.mocked(dareService.acceptDare).mockResolvedValue({ success: false, error: "Request expired" });
  await expect(playResponseActions.acceptDare("dare", "recipient")).rejects.toThrow("Request expired");
});

test("voice proof uses the existing TEXT contract and propagates submission failure", async () => {
  jest.mocked(uploadOptimizedMedia).mockResolvedValue({ url: "https://media/voice.webm", contentType: "audio/webm", size: 4, mediaKind: "audio" });
  jest.mocked(dareService.submitProof).mockResolvedValue({ success: false, error: "Connection lost" });
  await expect(playResponseActions.submitDare("dare", "recipient", { blob: new Blob(["voice"]), type: "audio" })).rejects.toThrow("Connection lost");
  expect(dareService.submitProof).toHaveBeenCalledWith("dare", "recipient", "https://media/voice.webm", "TEXT", undefined);
});

test("video cover uploads and reaches the persisted proof", async () => {
  jest.mocked(uploadOptimizedMedia)
    .mockResolvedValueOnce({ url: "https://media/video.mp4", contentType: "video/mp4", size: 4, mediaKind: "video" })
    .mockResolvedValueOnce({ url: "https://media/cover.webp", contentType: "image/webp", size: 4, mediaKind: "image" });
  jest.mocked(dareService.submitProof).mockResolvedValue({ success: true });
  await playResponseActions.submitDare("dare", "recipient", { blob: new Blob(["video"]), type: "video", cover: new Blob(["cover"]) });
  expect(dareService.submitProof).toHaveBeenCalledWith("dare", "recipient", "https://media/video.mp4", "VIDEO", "https://media/cover.webp");
});

test("upload failure prevents proof submission", async () => {
  jest.mocked(uploadOptimizedMedia).mockRejectedValue(new Error("Upload unavailable"));
  await expect(playResponseActions.submitDare("dare", "recipient", { blob: new Blob(["photo"]), type: "image" })).rejects.toThrow("Upload unavailable");
  expect(dareService.submitProof).not.toHaveBeenCalled();
});
