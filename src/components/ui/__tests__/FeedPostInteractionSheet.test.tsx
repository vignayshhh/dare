import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FeedPostInteractionSheet } from "../FeedPostInteractionSheet";

describe("FeedPostInteractionSheet", () => {
  beforeEach(() => { HTMLDialogElement.prototype.showModal = jest.fn(); });

  it("offers post-based actions and keeps the post attached", async () => {
    const onSelect = jest.fn();
    const source = { kind: "post" as const, id: "post-1", circleId: "circle-1" };
    render(<FeedPostInteractionSheet input={{ source }} onClose={jest.fn()} onSelect={onSelect} />);
    expect(screen.getByText("Start something fun", { exact: false })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Start a Dare/i, hidden: true }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith("dare", source));
  });

  it("offers the same actions for a story and preserves its source", async () => {
    const onSelect = jest.fn();
    const source = { kind: "story" as const, id: "story-1", circleId: "circle-1" };
    render(<FeedPostInteractionSheet input={{ source }} onClose={jest.fn()} onSelect={onSelect} />);
    expect(screen.getByText(/based on this story/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Make a Prediction/i, hidden: true }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith("prediction", source));
  });

  it("finishes the close transition before unmounting", () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    const source = { kind: "post" as const, id: "post-1", circleId: "circle-1" };
    render(<FeedPostInteractionSheet input={{ source }} onClose={onClose} onSelect={jest.fn()} />);

    act(() => { jest.advanceTimersByTime(20); });
    fireEvent.click(screen.getByRole("button", { name: "Close interaction choices", hidden: true }));
    expect(onClose).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(230); });
    expect(onClose).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
