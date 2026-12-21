import { useCirclesStore } from '../useCirclesStore';
import { circlesService } from '@/middleware/services/circles.service';

jest.mock('@/middleware/services/circles.service', () => ({
  circlesService: { list: jest.fn() },
}));
jest.mock('@/lib/circleContext', () => ({ setActiveCircleId: jest.fn() }));
jest.mock('../resetCircleState', () => ({ resetCircleState: jest.fn() }));

const circle = {
  id: 'circle-1', chatEpoch: 'epoch-1', ownerId: 'user-1', name: 'Friends', avatar: '',
  invitePermission: 'members' as const, createdAt: '', darrenEnabled: true, members: [],
};

beforeEach(() => {
  localStorage.clear();
  useCirclesStore.setState({ userId: null, circles: [], activeId: null, ready: false, error: '', pickerOpen: false });
  jest.clearAllMocks();
});

test('restored Circle cache cannot enable analysis before a fresh settings load', async () => {
  localStorage.setItem('dare-circles-cache:user-1', JSON.stringify({ circles: [circle], activeId: circle.id }));
  useCirclesStore.getState().restore('user-1');
  expect(useCirclesStore.getState().circles[0].darrenEnabled).toBe(false);

  jest.mocked(circlesService.list).mockResolvedValue([circle]);
  await useCirclesStore.getState().load('user-1');
  expect(useCirclesStore.getState().circles[0].darrenEnabled).toBe(true);
});
