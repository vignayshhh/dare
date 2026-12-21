import { fireEvent, render, screen } from '@testing-library/react';
import { DarrenSuggestionInline } from '../DarrenSuggestionInline';
import type { IntelligenceSuggestion } from '@/services/intelligence';

jest.mock('next/image', () => function MockImage(props: { alt: string }) { return <span role="img" aria-label={props.alt} />; });

const suggestion: IntelligenceSuggestion = {
  key: 'circle:message:promise', ruleId: 'test-rule', messageId: 'message', circleId: 'circle',
  category: 'promise', title: 'Biryani treat', description: 'Rahul may buy biryani.', confidence: 92,
  reasons: ['commitment'], subjectId: 'rahul', subjectName: 'Rahul', requiresSubjectSelection: false,
  expiresAt: new Date(Date.now() + 60000).toISOString(),
};

test('expands inline and creates for the identified subject', () => {
  const create = jest.fn();
  render(<DarrenSuggestionInline suggestion={suggestion} members={[{ id: 'rahul', name: 'Rahul' }]} currentUserId="rahul" now={Date.now()} busy={false} showPreference error="" onCreate={create} onIgnore={() => {}} onPreference={() => {}} onDecision={() => {}} onDismissClaim={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: /Darren noticed something/i }));
  expect(screen.getByText('Biryani treat')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Create' }));
  expect(create).toHaveBeenCalledWith('rahul');
});

test('only the commitment subject can accept a claimed suggestion', () => {
  const decision = jest.fn();
  const claim = { id: 'claim', suggestionKey: suggestion.key, status: 'awaiting_confirmation' as const, proposerId: 'vignesh', proposerName: 'Vignesh', subjectId: 'rahul', subjectName: 'Rahul' };
  const view = render(<DarrenSuggestionInline suggestion={suggestion} claim={claim} members={[]} currentUserId="vignesh" now={Date.now()} busy={false} showPreference={false} onCreate={() => {}} onIgnore={() => {}} onPreference={() => {}} onDecision={decision} onDismissClaim={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: /Darren noticed something/i }));
  expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument();
  view.rerender(<DarrenSuggestionInline suggestion={suggestion} claim={claim} members={[]} currentUserId="rahul" now={Date.now()} busy={false} showPreference={false} onCreate={() => {}} onIgnore={() => {}} onPreference={() => {}} onDecision={decision} onDismissClaim={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: 'Accept' }));
  expect(decision).toHaveBeenCalledWith(true);
});

test('requires a subject selection before creating an ambiguous commitment', () => {
  const create = jest.fn();
  render(<DarrenSuggestionInline suggestion={{ ...suggestion, requiresSubjectSelection: true, subjectId: null }} members={[{ id: 'rahul', name: 'Rahul' }]} currentUserId="vignesh" now={Date.now()} busy={false} showPreference={false} onCreate={create} onIgnore={() => {}} onPreference={() => {}} onDecision={() => {}} onDismissClaim={() => {}} />);
  fireEvent.click(screen.getByRole('button', { name: /Darren noticed something/i }));
  expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();
  fireEvent.change(screen.getByLabelText('Who should confirm this?'), { target: { value: 'rahul' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create' }));
  expect(create).toHaveBeenCalledWith('rahul');
});

test('message author can dismiss a claimed suggestion for everyone', () => {
  const dismiss = jest.fn();
  render(<DarrenSuggestionInline suggestion={suggestion} claim={{ id: 'claim', suggestionKey: suggestion.key, status: 'awaiting_confirmation', proposerId: 'vignesh', proposerName: 'Vignesh', subjectId: 'rahul', subjectName: 'Rahul' }} members={[]} currentUserId="rahul" now={Date.now()} busy={false} showPreference onCreate={() => {}} onIgnore={() => {}} onPreference={() => {}} onDecision={() => {}} onDismissClaim={dismiss} />);
  fireEvent.click(screen.getByRole('button', { name: /Darren noticed something/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Dismiss this suggestion for everyone' }));
  expect(dismiss).toHaveBeenCalledTimes(1);
});
