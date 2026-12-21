import { render, screen, fireEvent, act } from '@testing-library/react';
import { VerdictCard } from '../VerdictsScreen';
import type { VerdictDTO } from '@/types/verdict';

jest.mock('../../ui/Avatar', () => ({ Avatar: ({ alt }: { alt: string }) => <span aria-label={alt} /> }));
jest.mock('@/stores/useVerdictsStore', () => ({ useVerdictsStore: jest.fn() }));
const verdict = {
  id: 'v1', author: { id: 'a', username: 'aakash', display_name: 'Aakash' },
  question: 'Keep the haircut?', description: 'Description must stay hidden',
  choice_one_text: 'Keep', choice_two_text: 'Change', media_type: 'PHOTO', media_url: '/test.jpg',
  scope: 'friends', created_at: new Date().toISOString(), total_votes: 48,
  choice_one_votes: 37, choice_two_votes: 11, comments_count: 6, my_vote: null,
  voter_preview: [{ id: 'b', username: 'meera', display_name: 'Meera', choice: 'one' }],
} as VerdictDTO;

test('keeps the optimistic result visible and prevents conflicting clicks while saving', () => {
  const onVote = jest.fn();
  const onUndoVote = jest.fn();
  const props = { verdict: { ...verdict, my_vote: 'one' as const }, hasVoted: true, onVote, onUndoVote, onOpen: jest.fn(), onOpenVoters: jest.fn() };
  const { rerender } = render(<VerdictCard {...props} pending />);
  expect(screen.getByRole('status')).toHaveTextContent('Saving');
  expect(screen.getByLabelText('Vote results')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Change' }));
  expect(onVote).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Undo vote' })).not.toBeInTheDocument();
  rerender(<VerdictCard {...props} pending={false} />);
  fireEvent.click(screen.getByRole('button', { name: 'Change' }));
  expect(onVote).toHaveBeenCalledWith('two');
});

test('preserves media and choices, reveals results only with a vote, hides them on rollback', () => {
  const onVote = jest.fn();
  const props = { verdict, hasVoted: false, onVote, onUndoVote: jest.fn(), onOpen: jest.fn(), onOpenVoters: jest.fn() };
  const { rerender } = render(<VerdictCard {...props} />);
  expect(screen.getByRole('img', { name: verdict.question })).toBeInTheDocument();
  expect(screen.queryByText(verdict.description!)).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Vote results')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Open comments')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('See who voted')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Keep' }));
  expect(onVote).toHaveBeenCalledWith('one');
  rerender(<VerdictCard {...props} verdict={{ ...verdict, my_vote: 'one' }} hasVoted />);
  expect(screen.getByLabelText('Vote results')).toBeInTheDocument();
  expect(screen.getByLabelText('Open comments')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Keep' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: 'Change' })).toBeInTheDocument();
  rerender(<VerdictCard {...props} />);
  expect(screen.queryByLabelText('Vote results')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Open comments')).not.toBeInTheDocument();
});

test('holding the selected choice undoes once without voting again on release', () => {
  jest.useFakeTimers();
  // jsdom needs pointer coordinates and button information for hold gestures.
  const original = window.PointerEvent;
  window.PointerEvent = MouseEvent as typeof PointerEvent;
  const onVote = jest.fn();
  const onUndoVote = jest.fn();
  const props = { verdict: { ...verdict, my_vote: 'one' as const }, hasVoted: true, onVote, onUndoVote, onOpen: jest.fn(), onOpenVoters: jest.fn() };
  const { rerender, unmount } = render(<VerdictCard {...props} />);
  const button = screen.getByRole('button', { name: 'Keep' });
  fireEvent.pointerDown(button, { button: 0, clientX: 20, clientY: 20 });
  act(() => jest.advanceTimersByTime(650));
  expect(onUndoVote).toHaveBeenCalledTimes(1);
  rerender(<VerdictCard {...props} verdict={verdict} hasVoted={false} />);
  fireEvent.pointerUp(button);
  fireEvent.click(button);
  expect(onVote).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('Vote results')).not.toBeInTheDocument();
  rerender(<VerdictCard {...props} />);
  fireEvent.pointerDown(button, { button: 0, clientX: 20, clientY: 20 });
  fireEvent.pointerMove(button, { clientX: 20, clientY: 40 });
  act(() => jest.advanceTimersByTime(700));
  expect(onUndoVote).toHaveBeenCalledTimes(1);
  fireEvent.pointerDown(button, { button: 0 });
  fireEvent.pointerUp(button);
  act(() => jest.advanceTimersByTime(700));
  expect(onUndoVote).toHaveBeenCalledTimes(1);
  unmount();
  window.PointerEvent = original;
  jest.useRealTimers();
});
