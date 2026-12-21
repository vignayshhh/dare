import { mediaKindForFile, validateEventMedia, EVENT_VOICE_MAX_BYTES } from "@/lib/eventMedia";

describe("Event media constraints", () => {
  it("recognizes supported media and rejects unknown types", () => {
    expect(mediaKindForFile(new File(["x"], "photo.jpg", { type: "image/jpeg" }))).toBe("image");
    expect(mediaKindForFile(new File(["x"], "voice.webm", { type: "audio/webm" }))).toBe("audio");
    expect(validateEventMedia(new File(["x"], "bad.exe", { type: "application/octet-stream" }))).toContain("image");
  });

  it("enforces the smaller voice upload limit", () => {
    const file = new File([new Uint8Array(EVENT_VOICE_MAX_BYTES + 1)], "voice.webm", { type: "audio/webm" });
    expect(validateEventMedia(file)).toContain("10 MB");
  });
});
