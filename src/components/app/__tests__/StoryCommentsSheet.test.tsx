import { fireEvent, render, screen } from "@testing-library/react";
import { StoryCommentsSheet } from "../StoryCommentsSheet";
import { storyCommentService } from "../../../middleware/services/story-comment.service";

jest.mock("../../../middleware/services/story-comment.service", () => ({
  storyCommentService: { list: jest.fn(), create: jest.fn() },
}));

it("keeps sample story comments local to the preview", () => {
  render(<StoryCommentsSheet storyId="sample-story-1" currentUserId="" previewMode onClose={jest.fn()} />);
  expect(screen.getByText("Okay, we need the full story 👀")).toBeInTheDocument();
  fireEvent.change(screen.getByRole("textbox", { name: "Write a story comment" }), { target: { value: "I'm in" } });
  fireEvent.click(screen.getByRole("button", { name: "Post story comment" }));
  expect(screen.getByText("I'm in")).toBeInTheDocument();
  expect(storyCommentService.list).not.toHaveBeenCalled();
  expect(storyCommentService.create).not.toHaveBeenCalled();
});
