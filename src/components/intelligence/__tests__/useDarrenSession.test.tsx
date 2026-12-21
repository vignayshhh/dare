import { act, renderHook, waitFor } from '@testing-library/react';
import { useDarrenSession } from '../useDarrenSession';
import { circlesService } from '@/middleware/services/circles.service';
import type { CircleChatMessage } from '@/middleware/services/circle-chat.service';

jest.mock('@/middleware/services/circles.service', () => ({ circlesService: {
  darrenPreferences: jest.fn(), darrenMemberPrivacy: jest.fn(), darrenSuggestions: jest.fn(),
} }));

const message = (seq: number): CircleChatMessage => ({
  id: `m${seq}`, circle_id: 'c', author_id: 'a', author_name: 'Arun', body: 'Hello everyone',
  seq, created_at: new Date().toISOString(), source_message_id: null,
  interaction_kind: null, interaction_id: null, status: null,
});

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(circlesService.darrenPreferences).mockResolvedValue({ analyzeMessages: true, mutedCategories: [] });
  jest.mocked(circlesService.darrenMemberPrivacy).mockResolvedValue([{ user_id: 'a', analyze_messages: true, muted_categories: [] }]);
  jest.mocked(circlesService.darrenSuggestions).mockResolvedValue([]);
});

test('hydrates pending suggestions once, not on each chat arrival; existing Darren event refreshes', async () => {
  const initial = { circleId: 'c', enabled: true, userId: 'a', members: [{ id: 'a', name: 'Arun' }],
    messages: [message(1)], loading: false, version: 0, settingVersion: 0 };
  const { rerender } = renderHook(props => useDarrenSession(props), { initialProps: initial });
  await waitFor(() => expect(circlesService.darrenSuggestions).toHaveBeenCalledTimes(1));
  await act(async () => { rerender({ ...initial, messages: [message(1), message(2)] }); });
  expect(circlesService.darrenSuggestions).toHaveBeenCalledTimes(1);
  expect(circlesService.darrenMemberPrivacy).toHaveBeenCalledTimes(1);
  rerender({ ...initial, messages: [message(1), message(2)], version: 1 });
  await waitFor(() => expect(circlesService.darrenSuggestions).toHaveBeenCalledTimes(2));
  expect(circlesService.darrenSuggestions).toHaveBeenLastCalledWith('c', ['m1', 'm2']);
});

test('disabled feature performs no Darren reads', async () => {
  renderHook(() => useDarrenSession({ circleId: 'c', enabled: false, userId: 'a', members: [],
    messages: [message(1)], loading: false, version: 0, settingVersion: 0 }));
  await act(async () => {});
  expect(circlesService.darrenPreferences).not.toHaveBeenCalled();
  expect(circlesService.darrenSuggestions).not.toHaveBeenCalled();
});
