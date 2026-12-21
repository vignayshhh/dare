import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PlayResponseScreen } from "../PlayResponseScreen";
import { ResponseCapture } from "../ResponseCapture";

jest.mock("../../ui/Avatar", () => ({ Avatar: () => <span>Avatar</span> }));
jest.mock("@/utils/mediaUpload", () => ({ validateMediaSelection: jest.fn().mockResolvedValue({ valid: true }) }));

const base = { actorName: "Aanya", prompt: "What is your most chaotic habit?", onBack: jest.fn() };
beforeEach(() => { jest.clearAllMocks(); URL.createObjectURL = jest.fn(() => "blob:proof"); URL.revokeObjectURL = jest.fn(); });

test("truth requires review and retains a draft on failed send", async () => {
  const onSend = jest.fn().mockRejectedValueOnce(new Error("Connection lost. Try again.")).mockResolvedValueOnce(undefined);
  render(<PlayResponseScreen {...base} kind="truth" onSend={onSend} />);
  expect(screen.getByRole("button", { name: "Review response" })).toBeDisabled();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "I narrate my life to my cat." } });
  fireEvent.click(screen.getByRole("button", { name: "Review response" }));
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Send my truth" }));
  await screen.findByText("Connection lost. Try again.");
  expect(screen.getByText("I narrate my life to my cat.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Send my truth" }));
  await screen.findByText("Truth, told.");
  expect(onSend).toHaveBeenLastCalledWith({ answer: "I narrate my life to my cat.", media: undefined });
});

test("truth keeps the draft after 15 minutes and only sends on explicit confirmation", async () => {
  jest.useFakeTimers();
  const onSend = jest.fn().mockResolvedValue(undefined);
  render(<PlayResponseScreen {...base} kind="truth" onSend={onSend} />);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "Latest answer" } });
  await act(async () => { jest.advanceTimersByTime(24 * 60 * 60 * 1000); });
  expect(onSend).not.toHaveBeenCalled();
  expect(screen.getByRole("textbox")).toHaveValue("Latest answer");
  fireEvent.click(screen.getByRole("button", { name: "Review response" }));
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send my truth" })); });
  expect(onSend).toHaveBeenCalledTimes(1);
  expect(onSend).toHaveBeenCalledWith({ answer: "Latest answer", media: undefined });
  jest.useRealTimers();
});

test("dare waits for acceptance, reviews gallery proof and revokes it on exit", async () => {
  const onAccept = jest.fn().mockResolvedValue(undefined);
  const onSend = jest.fn().mockResolvedValue(undefined);
  const view = render(<PlayResponseScreen {...base} kind="dare" preview onAccept={onAccept} onSend={onSend} />);
  expect(screen.queryByRole("button", { name: /Open camera/ })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /I’m in/ }));
  await screen.findByRole("button", { name: /Open camera/ });
  expect(onAccept).toHaveBeenCalledTimes(1);
  const blob = new File(["photo"], "proof.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("Attach dare proof"), { target: { files: [blob] } });
  await screen.findByAltText("Your dare proof, ready to review");
  expect(onSend).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Send proof" }));
  await screen.findByText("Preview complete. Nothing was posted.");
  view.unmount();
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:proof");
});

test("accepted dare remains available after a day and ignores old local expiry flags", async () => {
  jest.useFakeTimers();
  localStorage.setItem("dare_expired_old-dare", "true");
  const onSend = jest.fn().mockResolvedValue(undefined);
  render(<PlayResponseScreen {...base} kind="dare" accepted onSend={onSend} />);
  await act(async () => { jest.advanceTimersByTime(24 * 60 * 60 * 1000); });
  expect(screen.getByRole("button", { name: /Open camera/ })).toBeEnabled();
  await act(async () => {
    fireEvent.change(screen.getByLabelText("Attach dare proof"), { target: { files: [new File(["proof"], "proof.jpg", { type: "image/jpeg" })] } });
  });
  expect(screen.getByRole("button", { name: "Send proof" })).toBeEnabled();
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Send proof" })); });
  expect(onSend).toHaveBeenCalledTimes(1);
  localStorage.removeItem("dare_expired_old-dare");
  jest.useRealTimers();
});

test("late camera permission resolution after unmount stops every track", async () => {
  let resolve!: (stream: MediaStream) => void;
  const stop = jest.fn();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: jest.fn(() => new Promise<MediaStream>((done) => { resolve = done; })) } });
  const view = render(<ResponseCapture mode="camera" onClose={jest.fn()} onCapture={jest.fn()} />);
  view.unmount();
  await act(async () => { resolve({ getTracks: () => [{ stop }] } as unknown as MediaStream); });
  await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
});
