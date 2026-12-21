import { getCardSource, setCardSource, sourceTime } from '../cardSource';
import { setActiveCircleId } from '../circleContext';

afterEach(() => { setCardSource(null); setActiveCircleId(null); });

test('source drafts are only usable in their original Circle', () => {
  setActiveCircleId('one');
  setCardSource({ kind: 'story', id: 'story', circleId: 'one' });
  expect(getCardSource()?.id).toBe('story');
  setActiveCircleId('two');
  expect(getCardSource()).toBeNull();
  setCardSource(null);
  setActiveCircleId('one');
  expect(getCardSource()).toBeNull();
});

test('today uses a local time; earlier days use a date without a time', () => {
  const now = new Date(2026, 9, 29, 0, 30);
  const today = new Date(2026, 9, 29, 0, 15);
  const yesterday = new Date(2026, 9, 28, 23, 59);
  expect(sourceTime(today.toISOString(), now)).toBe(today.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }));
  expect(sourceTime(yesterday.toISOString(), now)).toBe(yesterday.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }));
  expect(sourceTime('not a date', now)).toBe('');
});
