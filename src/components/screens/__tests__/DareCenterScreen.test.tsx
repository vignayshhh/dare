import { fireEvent, render, screen } from "@testing-library/react";
import { DareCenterScreen } from "../DareCenterScreen";

function setup() {
  const props = { onBack: jest.fn(), onOpenCreate: jest.fn(), onOpenDares: jest.fn(), onOpenDaily: jest.fn(), onOpenFeed: jest.fn(), onOpenMain: jest.fn(), onOpenAlerts: jest.fn(), onOpenChat: jest.fn(), onOpenBirthdayRoom: jest.fn(), onOpenCircle: jest.fn() };
  render(<DareCenterScreen {...props} />);
  return props;
}

beforeAll(() => { Element.prototype.scrollTo = jest.fn(); });

test.each([
  ["Meet Dare", "onOpenCreate"], ["Friend Dares", "onOpenAlerts"],
  ["Truths", "onOpenMain"], ["Community Dares", "onOpenMain"],
  ["Stories", "onOpenFeed"], ["Chats", "onOpenChat"],
  ["Your Circle", "onOpenCircle"], ["Match Hour", "onOpenDaily"],
  ["Birthday Room", "onOpenBirthdayRoom"],
] as const)("%s opens its real destination only when requested", (label, callback) => {
  const props = setup();
  fireEvent.click(screen.getByRole("button", { name: `Explore ${label}` }));
  Object.values(props).forEach(handler => expect(handler).not.toHaveBeenCalled());
  fireEvent.click(screen.getByTestId("dare-center-destination"));
  expect(props[callback]).toHaveBeenCalledTimes(1);
  Object.entries(props).filter(([key]) => key !== callback).forEach(([, handler]) => expect(handler).not.toHaveBeenCalled());
});

test("interactive examples remain local and reset when revisiting", () => {
  const props = setup();
  fireEvent.click(screen.getByRole("button", { name: "Explore Multilike" }));
  fireEvent.click(screen.getByRole("button", { name: "Try a demo like" }));
  expect(screen.getByText("1 tap of appreciation")).toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: "All features" })[0]);
  fireEvent.click(screen.getByRole("button", { name: "Explore Multilike" }));
  expect(screen.queryByText("1 tap of appreciation")).not.toBeInTheDocument();
  fireEvent.click(screen.getAllByRole("button", { name: "All features" })[0]);
  fireEvent.click(screen.getByRole("button", { name: "Explore Truths" }));
  fireEvent.click(screen.getByRole("button", { name: /^Truth$/ }));
  expect(screen.getByText("Truth picked. Demo only — no vote sent.")).toBeInTheDocument();
  Object.values(props).forEach(handler => expect(handler).not.toHaveBeenCalled());
});
