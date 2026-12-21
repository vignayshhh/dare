import { getCinematicTextPreviewKind } from "../textCardPreview";

describe("published text-card layout", () => {
  it("uses the finalized fixed layout for a real text-only card", () => {
    expect(getCinematicTextPreviewKind("9db5c876-real-card", undefined, "promise")).toBe("promise");
  });

  it("keeps media cards on the dedicated fixed media layout", () => {
    expect(getCinematicTextPreviewKind("9db5c876-real-card", "https://example.com/photo.jpg", "promise")).toBeUndefined();
  });

  it("preserves the explicit preview category", () => {
    expect(getCinematicTextPreviewKind("local-rumour-card-preview")).toBe("rumour");
  });
});
