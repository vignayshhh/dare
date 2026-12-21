import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import type { ChatInteractionKind, ChatSource } from '@/lib/chatContext';
import { createUuid } from '@/utils/uuid';
import { validateMediaSelection } from '@/utils/mediaUpload';

export type CircleReplyPreview = { id: string; author_name: string; body: string; image_path?: string | null };
export type CircleSendOptions = { imagePath?: string; reply?: CircleReplyPreview };
export type CircleWallPhoto = { id: string; authorId: string; createdAt: string; url: string };
export type CircleChatReaction = { message_id: string; user_id: string; emoji: string };
export const WALL_PHOTO_MESSAGE = 'Added to Circle Wall';
const WALL_PAGE_SIZE = 24;

export interface CircleChatMessage extends ChatSource {
  seq: number;
  created_at: string;
  source_message_id: string | null;
  interaction_kind: ChatInteractionKind | null;
  interaction_id: string | null;
  status: string | null;
  status_until?: string | null;
  delivery?: 'sending' | 'failed';
  /** Development-only visual fixture. Never stored or submitted. */
  demo?: true;
  image_path?: string | null;
  reply_to_id?: string | null;
  reply_preview?: CircleReplyPreview | null;
}
const columns = '*';
export const CHAT_PAGE_SIZE = 40;

export function mergeChatMessages(current: CircleChatMessage[], incoming: CircleChatMessage[]) {
  const rows = new Map(current.map(row => [row.id, row]));
  incoming.forEach(row => rows.set(row.id, row));
  return [...rows.values()].sort((a, b) => a.seq - b.seq);
}

export const circleChatService = {
  async reactions(messageIds: string[]): Promise<CircleChatReaction[]> {
    if (!messageIds.length) return [];
    const { data, error } = await getSupabaseBrowserClient().from('circle_chat_reactions')
      .select('message_id,user_id,emoji').in('message_id', messageIds.slice(-300)).limit(3000);
    if (error) throw error;
    return (data || []) as CircleChatReaction[];
  },
  async toggleReaction(messageId: string, emoji: string): Promise<void> {
    const { error } = await getSupabaseBrowserClient().rpc('toggle_circle_chat_reaction', { p_message: messageId, p_emoji: emoji });
    if (error) throw error;
  },
  async topic(circleId: string, knownEpoch?: string) {
    // The Circle list is loaded before ChatList is displayed. Reusing its epoch
    // removes a REST read on every ordinary room entry. A topic rotation still
    // calls this without knownEpoch to obtain the new, membership-safe topic.
    if (knownEpoch) return `circle-chat:${circleId}:${knownEpoch}`;
    const { data, error } = await getSupabaseBrowserClient().from('circles').select('chat_epoch').eq('id', circleId).single();
    if (error || !data) throw error || new Error('Circle unavailable');
    return `circle-chat:${circleId}:${data.chat_epoch}`;
  },
  async page(circleId: string, before?: number): Promise<CircleChatMessage[]> {
    let query = getSupabaseBrowserClient().from('circle_chat_messages').select(columns)
      .eq('circle_id', circleId).order('seq', { ascending: false }).limit(CHAT_PAGE_SIZE);
    if (before !== undefined) query = query.lt('seq', before);
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as CircleChatMessage[];
  },
  async source(id: string): Promise<CircleChatMessage> {
    const { data, error } = await getSupabaseBrowserClient().from('circle_chat_messages').select(columns).eq('id', id).single();
    if (error || !data) throw error || new Error('Original message unavailable');
    return data as CircleChatMessage;
  },
  async range(circleId: string, firstSeq: number, lastSeq: number): Promise<CircleChatMessage[]> {
    const low = Math.min(firstSeq, lastSeq), high = Math.max(firstSeq, lastSeq);
    const { data, error } = await getSupabaseBrowserClient().from('circle_chat_messages').select(columns)
      .eq('circle_id', circleId).gte('seq', low).lte('seq', high).order('seq', { ascending: true }).limit(61);
    if (error) throw error;
    if ((data || []).length > 60) throw new Error('Select a range of 60 messages or fewer.');
    return (data || []) as CircleChatMessage[];
  },
  async send(id: string, circleId: string, body: string, options?: CircleSendOptions): Promise<CircleChatMessage> {
    const extended = Boolean(options?.imagePath || options?.reply);
    const { data, error } = await getSupabaseBrowserClient().rpc(extended ? 'send_circle_chat_content' : 'send_circle_chat', {
      p_id: id, p_circle: circleId, p_body: body,
      ...(extended ? { p_image_path: options?.imagePath ?? null, p_reply_to: options?.reply?.id ?? null } : {}),
    });
    if (error) throw error;
    return data as CircleChatMessage;
  },

  async wallPhotos(circleId: string, before?: number): Promise<{ photos: CircleWallPhoto[]; next: number | null }> {
    const client = getSupabaseBrowserClient();
    // Both markers are deliberate: a regular chat photo with the same caption stays in chat.
    let query = client.from('circle_chat_messages').select('id,seq,author_id,created_at,image_path')
      .eq('circle_id', circleId).eq('body', WALL_PHOTO_MESSAGE).like('image_path', `${circleId}/%/wall/%`)
      .order('seq', { ascending: false }).limit(WALL_PAGE_SIZE + 1);
    if (before !== undefined) query = query.lt('seq', before);
    const { data, error } = await query;
    if (error) throw error;
    if (!data?.length) return { photos: [], next: null };
    const rows = data.slice(0, WALL_PAGE_SIZE);
    const { data: urls, error: signingError } = await client.storage.from('circle-chat-images')
      .createSignedUrls(rows.map(row => row.image_path), 3600);
    if (signingError || !urls?.length) throw new Error('Could not load Circle photos.');
    const byPath = new Map(urls.map(item => [item.path, item.signedUrl]));
    const photos = rows.flatMap(row => {
      const url = byPath.get(row.image_path);
      return url ? [{ id: row.id, authorId: row.author_id, createdAt: row.created_at, url }] : [];
    });
    if (!photos.length) throw new Error('These Circle photos are unavailable.');
    return { photos, next: data.length > WALL_PAGE_SIZE ? Number(rows[rows.length - 1].seq) : null };
  },

  async uploadImage(circleId: string, userId: string, file: File, destination: 'chat' | 'wall' = 'chat'): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      throw new Error('Choose a JPG, PNG or WebP photo under 10 MB.');
    }
    const validation = await validateMediaSelection(file, 'messages');
    if (!validation.valid) throw new Error(validation.error || 'Invalid photo');
    const extension = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1];
    const folder = destination === 'wall' ? 'wall/' : '';
    const path = `${circleId}/${userId}/${folder}${createUuid()}.${extension}`;
    const { error } = await getSupabaseBrowserClient().storage.from('circle-chat-images').upload(path, file, { contentType: file.type, upsert: false });
    if (error) throw new Error('Could not upload the photo. Please try again.');
    return path;
  },

  async around(circleId: string, id: string): Promise<CircleChatMessage[]> {
    const client = getSupabaseBrowserClient();
    const { data: target, error } = await client.from('circle_chat_messages').select(columns).eq('circle_id', circleId).eq('id', id).maybeSingle();
    if (error || !target) throw new Error('This message is no longer available.');
    const [before, after] = await Promise.all([
      client.from('circle_chat_messages').select(columns).eq('circle_id', circleId).lt('seq', target.seq).order('seq', { ascending: false }).limit(20),
      client.from('circle_chat_messages').select(columns).eq('circle_id', circleId).gt('seq', target.seq).order('seq', { ascending: true }).limit(20),
    ]);
    if (before.error || after.error) throw new Error('Could not open the message.');
    return mergeChatMessages([], [...(before.data || []), target, ...(after.data || [])] as CircleChatMessage[]);
  },

  async imageUrl(path: string): Promise<string> {
    if (path.startsWith('/images/')) return path;
    const { data, error } = await getSupabaseBrowserClient().storage.from('circle-chat-images').createSignedUrl(path, 3600);
    if (error || !data?.signedUrl) throw new Error('Photo unavailable');
    return data.signedUrl;
  },
};
