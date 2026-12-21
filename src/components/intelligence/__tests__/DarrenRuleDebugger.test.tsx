import { fireEvent, render, screen, within } from '@testing-library/react';
import { DarrenRuleDebugger } from '../DarrenRuleDebugger';

test('debugger exposes the real engine decision and suppression without persistence', () => {
  render(<DarrenRuleDebugger />);
  fireEvent.click(screen.getByRole('button', { name: 'Analyze message' }));
  const result = screen.getByRole('heading', { name: 'Result' }).parentElement!;
  expect(within(result).getByText(/promise · \d+% · subject: Rahul/i)).toBeInTheDocument();
  expect(within(result).getByText(/if i get placed, i'll buy everyone biryani\./)).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Matched rules' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Candidate categories' })).toBeInTheDocument();
  expect(within(result).getByText('commitment')).toBeInTheDocument();
  expect(screen.getByText(/Speech act: commitment · relevance: social/i)).toBeInTheDocument();
  expect(screen.getByText(/Slots: proposer=Rahul;/i)).toBeInTheDocument();
  expect(screen.getByText(/Evidence messages:/i)).toBeInTheDocument();
  expect(screen.getByText(/Obligations:/i)).toBeInTheDocument();

  fireEvent.change(screen.getByLabelText('Message'), { target: { value: "I won't buy everyone dinner." } });
  fireEvent.click(screen.getByRole('button', { name: 'Analyze message' }));
  expect(within(result).getByText('No suggestion')).toBeInTheDocument();
  expect(within(result).getByText(/Suppressed:/)).toBeInTheDocument();
});
