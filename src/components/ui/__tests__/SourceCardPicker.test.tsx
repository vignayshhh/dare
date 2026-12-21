import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SourceCardPicker } from "../SourceCardPicker";

describe("SourceCardPicker", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = jest.fn();
  });

  it("offers a Dare from a feed post and keeps its source", async () => {
    const onSelect = jest.fn();
    const source = { kind: "post" as const, id: "post-1", circleId: "circle-1" };
    render(<SourceCardPicker input={{ source }} onClose={jest.fn()} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Dare", hidden: true }));
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith("dare", source));
  });
});
