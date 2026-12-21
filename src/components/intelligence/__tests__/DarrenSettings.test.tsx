import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DarrenSettings } from '../DarrenSettings';
import { circlesService } from '@/middleware/services/circles.service';

jest.mock('@/middleware/services/circles.service', () => ({ circlesService: {
  darrenPreferences: jest.fn(), setDarrenPreferences: jest.fn(), manage: jest.fn(),
} }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(circlesService.darrenPreferences).mockResolvedValue({ analyzeMessages: false, mutedCategories: [] });
  jest.mocked(circlesService.setDarrenPreferences).mockResolvedValue({ analyzeMessages: true, mutedCategories: [] });
  jest.mocked(circlesService.manage).mockResolvedValue(undefined);
});

test('Circle owner can enable Darren and members must opt in separately', async () => {
  const changed = jest.fn().mockResolvedValue(undefined);
  render(<DarrenSettings circleId="circle" enabled={false} owner onChanged={changed} />);
  const circleToggle = screen.getByRole('checkbox', { name: 'Enable for this Circle' });
  const personalToggle = screen.getByRole('checkbox', { name: 'Analyze my messages' });
  expect(circleToggle).not.toBeChecked();
  expect(personalToggle).not.toBeChecked();
  fireEvent.click(circleToggle);
  await waitFor(() => expect(circlesService.manage).toHaveBeenCalledWith('circle', 'darren', 'true'));
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
  fireEvent.click(personalToggle);
  await waitFor(() => expect(circlesService.setDarrenPreferences).toHaveBeenCalledWith({ analyzeMessages: true, mutedCategories: [] }));
});

test('ordinary member can opt out but cannot change Circle switch', async () => {
  jest.mocked(circlesService.darrenPreferences).mockResolvedValue({ analyzeMessages: true, mutedCategories: [] });
  render(<DarrenSettings circleId="circle" enabled owner={false} onChanged={async () => {}} />);
  expect(screen.getByRole('checkbox', { name: 'Enable for this Circle' })).toBeDisabled();
  await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Analyze my messages' })).toBeChecked());
  fireEvent.click(screen.getByRole('checkbox', { name: 'Analyze my messages' }));
  await waitFor(() => expect(circlesService.setDarrenPreferences).toHaveBeenCalledWith({ analyzeMessages: false, mutedCategories: [] }));
});
