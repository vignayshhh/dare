import { fireEvent, render, screen } from "@testing-library/react";
import { highlightPeople, WeekHighlightPortraits } from "../WeekHighlightPortraits";
import type { WeekHighlight } from "@/stores/useWeekHighlightsStore";

jest.mock("@/hooks/useUserAvatar", () => ({ useUserAvatar: () => ({ avatar: "" }) }));
jest.mock("../Avatar", () => ({ isPlaceholderAvatarUrl: (url?: string) => !url }));

const highlight: WeekHighlight = {
  id: "saved", circleId: "circle", sourceId: "prediction", kind: "prediction",
  statement: "Will Arjun confess?", actor: { id: "priya", name: "Priya", avatar: "/priya.jpg" },
  target: { id: "arjun", name: "Arjun", avatar: "/arjun.jpg" }, targetType: "person",
  action: "predicts about", sourceSection: "upcoming", addedAt: "2026-11-02T12:00:00Z",
};

function loadPortrait(name: string, width: number, height: number) {
  const image = screen.getByAltText(name);
  Object.defineProperties(image, {
    naturalWidth: { configurable: true, value: width },
    naturalHeight: { configurable: true, value: height },
  });
  fireEvent.load(image);
  return image;
}

test("a prediction preserves author and subject as separate portraits", () => {
  render(<WeekHighlightPortraits highlight={highlight} />);
  expect(screen.getByAltText("Priya")).toHaveAttribute("src", "/priya.jpg");
  expect(screen.getByAltText("Arjun")).toHaveAttribute("src", "/arjun.jpg");
});

test("groups, topics, and self-directed declarations use one portrait", () => {
  expect(highlightPeople({ ...highlight, targetType: "group" })).toEqual([highlight.actor]);
  expect(highlightPeople({ ...highlight, targetType: "topic" })).toEqual([highlight.actor]);
  expect(highlightPeople({ ...highlight, target: highlight.actor })).toEqual([highlight.actor]);
  expect(highlightPeople({ ...highlight, targetType: undefined, target: { name: "the Circle", avatar: "/old-placeholder.jpg" } })).toEqual([highlight.actor]);
});

test("missing target photo still preserves the second person's identity", () => {
  render(<WeekHighlightPortraits highlight={{ ...highlight, target: { id: "arjun", name: "Arjun" } }} />);
  loadPortrait("Priya", 600, 600);
  expect(screen.getByRole("img", { name: "Arjun, profile photo unavailable" })).toBeVisible();
  expect(screen.getByAltText("Priya")).toBeVisible();
});

test("failed profile images fall back to the person's initials", () => {
  render(<WeekHighlightPortraits highlight={highlight} />);
  fireEvent.error(screen.getByAltText("Arjun"));
  expect(screen.getByRole("img", { name: "Arjun, profile photo unavailable" })).toHaveTextContent("A");
});

test("photo proportions choose staggered, mixed, or stacked framing", () => {
  const { container } = render(<WeekHighlightPortraits highlight={highlight} />);
  loadPortrait("Priya", 600, 900);
  loadPortrait("Arjun", 600, 600);
  expect(container.querySelector(".week-portraits")).toHaveAttribute("data-layout", "staggered");
  loadPortrait("Arjun", 1600, 900);
  expect(container.querySelector(".week-portraits")).toHaveAttribute("data-layout", "mixed");
  loadPortrait("Priya", 1400, 900);
  expect(container.querySelector(".week-portraits")).toHaveAttribute("data-layout", "stacked");
  expect(container.querySelectorAll(".week-portrait-ambient")).toHaveLength(2);
  expect(screen.getAllByRole("img")).toHaveLength(2);
});

test("a replacement photo is measured again and old decorative imagery disappears", () => {
  const { container, rerender } = render(<WeekHighlightPortraits highlight={highlight} />);
  loadPortrait("Priya", 600, 600);
  loadPortrait("Arjun", 1600, 900);
  expect(container.querySelector(".week-portraits")).toHaveAttribute("data-layout", "mixed");
  rerender(<WeekHighlightPortraits highlight={{ ...highlight, target: { ...highlight.target, avatar: "/new-arjun.jpg" } }} />);
  expect(container.querySelector('.week-portrait-ambient[src="/arjun.jpg"]')).toBeNull();
  loadPortrait("Arjun", 600, 900);
  expect(container.querySelector(".week-portraits")).toHaveAttribute("data-layout", "staggered");
});

test("solo landscape photos retain one portrait without duplicating accessible images", () => {
  const { container } = render(<WeekHighlightPortraits highlight={{ ...highlight, targetType: "group" }} />);
  loadPortrait("Priya", 1600, 600);
  expect(container.querySelector(".week-portraits")).toHaveAttribute("data-layout", "solo");
  expect(screen.getAllByRole("img")).toHaveLength(1);
});
