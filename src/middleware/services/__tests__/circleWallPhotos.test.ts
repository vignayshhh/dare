import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { circleChatService } from '../circle-chat.service';

jest.mock('@/lib/supabase/client', () => ({ getSupabaseBrowserClient: jest.fn() }));

test('wall pagination signs only marked Circle photos and pairs each signed object with its sender', async () => {
  const rows = Array.from({ length: 25 }, (_, index) => ({
    id: `photo-${index}`, seq: 50 - index, author_id: `friend-${index}`, created_at: '2026-01-01',
    image_path: `c/friend-${index}/wall/photo.jpg`,
  }));
  const query = {
    select: jest.fn().mockReturnThis(), eq: jest.fn().mockReturnThis(), like: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(), limit: jest.fn().mockReturnThis(),
    lt: jest.fn().mockResolvedValue({ data: rows, error: null }),
  };
  const signed = rows.slice(0, 24).reverse().map(row => ({ path: row.image_path, signedUrl: `signed-${row.id}` }));
  const sign = jest.fn().mockResolvedValue({ data: signed, error: null });
  const client = { from: jest.fn().mockReturnValue(query), storage: { from: jest.fn().mockReturnValue({ createSignedUrls: sign }) } };
  jest.mocked(getSupabaseBrowserClient).mockReturnValue(client as unknown as ReturnType<typeof getSupabaseBrowserClient>);

  const page = await circleChatService.wallPhotos('c', 51);

  expect(query.eq).toHaveBeenCalledWith('circle_id', 'c');
  expect(query.eq).toHaveBeenCalledWith('body', 'Added to Circle Wall');
  expect(query.like).toHaveBeenCalledWith('image_path', 'c/%/wall/%');
  expect(query.lt).toHaveBeenCalledWith('seq', 51);
  expect(client.storage.from).toHaveBeenCalledWith('circle-chat-images');
  expect(sign).toHaveBeenCalledWith(rows.slice(0, 24).map(row => row.image_path), 3600);
  expect(page.photos).toHaveLength(24);
  expect(page.photos[0]).toEqual({ id: 'photo-0', authorId: 'friend-0', createdAt: '2026-01-01', url: 'signed-photo-0' });
  expect(page.next).toBe(27);
});
