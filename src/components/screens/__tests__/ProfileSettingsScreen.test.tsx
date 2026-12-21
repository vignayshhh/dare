import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProfileSettingsScreen } from '../ProfileSettingsScreen';
import { circlesService } from '@/middleware/services/circles.service';
import { authService } from '@/middleware/services/auth-v2.service';

jest.mock('@/stores/useAuthStore-v2', () => ({ useAuthStore: (select: (state: unknown) => unknown) => select({ user: { id: 'me', username: 'aanya', displayName: 'Aanya', email: 'aanya@example.test' } }) }));
jest.mock('@/stores/useAppearanceStore', () => ({ useAppearanceStore: (select: (state: unknown) => unknown) => select({ theme: 'dark-premium', setTheme: jest.fn() }) }));
jest.mock('../../ui/Avatar', () => ({ Avatar: () => <span>Avatar</span> }));
jest.mock('@/middleware/services/auth-v2.service', () => ({ authService: { requestPasswordReset: jest.fn() } }));
jest.mock('@/middleware/services/circles.service', () => ({ circlesService: { darrenPreferences: jest.fn(), setDarrenPreferences: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(circlesService.darrenPreferences).mockResolvedValue({ analyzeMessages: false, mutedCategories: ['dare'] });
});

test('search finds profile controls and launches the existing editor', () => {
  const navigate = jest.fn();
  render(<ProfileSettingsScreen onBack={jest.fn()} onNavigate={navigate} onLogout={jest.fn()} />);
  fireEvent.change(screen.getByRole('textbox', { name: 'Search settings' }), { target: { value: 'bio' } });
  expect(screen.queryByRole('button', { name: 'Your dares' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Edit profile' }));
  expect(navigate).toHaveBeenCalledWith('edit');
});

test('failed Darren opt-in keeps the saved preference and shows an error', async () => {
  jest.mocked(circlesService.setDarrenPreferences).mockRejectedValue(new Error('Offline'));
  render(<ProfileSettingsScreen onBack={jest.fn()} onNavigate={jest.fn()} onLogout={jest.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Darren preferences' }));
  const toggle = await screen.findByRole('checkbox');
  expect(toggle).not.toBeChecked();
  fireEvent.click(toggle);
  await screen.findByRole('alert');
  expect(toggle).not.toBeChecked();
  expect(circlesService.setDarrenPreferences).toHaveBeenCalledWith({ analyzeMessages: true, mutedCategories: ['dare'] });
});

test('password reset only sends after an explicit action and prevents repeat send', async () => {
  jest.mocked(authService.requestPasswordReset).mockResolvedValue(undefined);
  render(<ProfileSettingsScreen onBack={jest.fn()} onNavigate={jest.fn()} onLogout={jest.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Account & security' }));
  expect(authService.requestPasswordReset).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Send password reset link' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Password reset link sent'));
  expect(authService.requestPasswordReset).toHaveBeenCalledWith('aanya@example.test');
  expect(screen.getByRole('button', { name: 'Send password reset link' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Back to settings' }));
  expect(screen.getByRole('heading', { name: 'Settings & activity' })).toBeInTheDocument();
});

test('logout requires confirmation and cancellation keeps the session', async () => {
  const logout = jest.fn().mockResolvedValue(undefined);
  render(<ProfileSettingsScreen onBack={jest.fn()} onNavigate={jest.fn()} onLogout={logout} />);
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
  expect(logout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Stay here' }));
  expect(logout).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
  fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
  await waitFor(() => expect(logout).toHaveBeenCalledTimes(1));
});
