import { createFeedLikeFeedback, feedHeartColor, FEED_HEART_PALETTE, likeDanceVariant } from "../feedLikeEffects";

describe("feed multi-like feedback", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
    jest.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
    jest.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });

  afterEach(() => { jest.restoreAllMocks(); jest.useRealTimers(); });

  it("alternates the original groove and new shuffle at successive 50-like milestones", () => {
    expect([50, 100, 150, 200, 250, 300].map(likeDanceVariant)).toEqual([
      "groove", "shuffle", "groove", "shuffle", "groove", "shuffle",
    ]);
  });

  it("keeps the default for the first 24 likes, then blends into wine red", () => {
    expect(feedHeartColor(1)).toBe(FEED_HEART_PALETTE[0]);
    expect(feedHeartColor(24)).toBe(FEED_HEART_PALETTE[0]);
    expect(feedHeartColor(25)).not.toBe(feedHeartColor(24));
    expect(feedHeartColor(25)).not.toBe(FEED_HEART_PALETTE[1]);
    expect(feedHeartColor(29)).toBe(FEED_HEART_PALETTE[1]);
    expect(feedHeartColor(49)).toBe(FEED_HEART_PALETTE[1]);
  });

  it("returns to default after the whole palette and starts a new cycle", () => {
    expect(feedHeartColor(154)).toBe(FEED_HEART_PALETTE[0]);
    expect(feedHeartColor(179)).toBe(FEED_HEART_PALETTE[1]);
  });

  it("visits every distinct accent in order before returning to default", () => {
    const expected = ["#fb625b", "#c7353c", "#c084fc", "#38bdf8", "#4ade80", "#facc15"];
    for (let stage = 0; stage < expected.length * 2; stage++) {
      const settledTap = stage * 25 + 4;
      expect(feedHeartColor(settledTap)).toBe(expected[stage % expected.length]);
      expect(feedHeartColor(stage * 25 + 24)).toBe(expected[stage % expected.length]);
    }
    for (let tap = 25; tap < 150; tap++) {
      expect(feedHeartColor(tap)).not.toBe(expected[0]);
    }
  });

  it("does not vibrate on ordinary likes or milestones", () => {
    const vibrate = jest.fn().mockReturnValue(true);
    Object.defineProperty(navigator, "vibrate", { configurable: true, value: vibrate });
    const feedback = createFeedLikeFeedback();
    [1, 25, 49, 50, 100].forEach((taps) => feedback.play(taps));
    expect(vibrate).not.toHaveBeenCalled();
    feedback.dispose();
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("keeps one continuous voice across likes and milestones, then fades and stops", () => {
    const voices: HTMLMediaElement[] = [];
    jest.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(function (this: HTMLMediaElement) {
      voices.push(this);
      return Promise.resolve();
    });
    const feedback = createFeedLikeFeedback();
    [1, 7, 13, 19, 25, 50].forEach((taps) => {
      feedback.play(taps);
      jest.advanceTimersByTime(100);
      expect(voices).toHaveLength(1);
    });
    const voice = voices[0];
    expect(voice.getAttribute("src")).toBe("/audio/likes/bubble-flow.wav?v=1");
    expect(voice.loop).toBe(true);
    expect(voice.preservesPitch).toBe(false);
    expect(voice.muted).toBe(false);
    expect(voice.playbackRate).toBeGreaterThan(1);
    const sustainedVolume = voice.volume;
    jest.advanceTimersByTime(600);
    expect(voice.volume).toBeLessThan(sustainedVolume);
    jest.advanceTimersByTime(200);
    expect(voice.volume).toBe(0);
    expect(voice.pause).toHaveBeenCalled();
    feedback.play(51);
    expect(voices).toHaveLength(2);
    expect(voices[1]).toBe(voice);
    feedback.dispose();
    feedback.play(52);
    expect(voices).toHaveLength(2);
    expect(voice.hasAttribute("src")).toBe(false);
    expect(jest.getTimerCount()).toBe(0);
  });

  it("handles denied playback and retries on the next gesture", async () => {
    const now = jest.spyOn(performance, "now").mockReturnValue(0);
    const play = jest.spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError"))
      .mockResolvedValue();
    const feedback = createFeedLikeFeedback();
    feedback.play(1);
    await Promise.resolve();
    await Promise.resolve();
    now.mockReturnValue(100);
    feedback.play(2);
    expect(play).toHaveBeenCalledTimes(2);
    feedback.dispose();
  });

  it("stops the continuous sound when the page is hidden", () => {
    const feedback = createFeedLikeFeedback();
    feedback.play(1);
    const hidden = jest.spyOn(document, "hidden", "get").mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
    hidden.mockRestore();
    feedback.dispose();
  });
});
