"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { circleChatService, WALL_PHOTO_MESSAGE, type CircleWallPhoto } from "@/middleware/services/circle-chat.service";
import { createUuid } from "@/utils/uuid";

export type { CircleWallPhoto };

type PendingPhoto = { file: File; messageId: string; path?: string; publishAttempted?: boolean };
type WallSession = {
  circleId: string | null;
  userId: string | null;
  active: boolean;
  request: number;
  reading: boolean;
  sending: boolean;
  pending?: PendingPhoto;
};

const emptyPage = { photos: [] as CircleWallPhoto[], next: null as number | null, loading: false, loadingMore: false, error: "" };

function releasePending(session: WallSession) {
  const pending = session.pending;
  session.pending = undefined;
  // A lost RPC response can race a commit. Only discard an upload we never tried to post.
  if (pending?.path && !pending.publishAttempted) {
    void getSupabaseBrowserClient().storage.from("circle-chat-images").remove([pending.path]).catch(() => {});
  }
}

export function useCircleWallPhotos(circleId: string | null, userId: string | null) {
  const session = useMemo<WallSession>(() => ({
    circleId, userId, active: false, request: 0, reading: false, sending: false,
  }), [circleId, userId]);
  const [page, setPage] = useState({ ...emptyPage, session, loading: Boolean(circleId && userId) });
  const [uploadSession, setUploadSession] = useState<WallSession | null>(null);
  const current = page.session === session ? page : emptyPage;

  const read = useCallback(async (before?: number) => {
    if (!session.active || !session.circleId || !session.userId || (before !== undefined && session.reading)) return;
    const request = ++session.request;
    session.reading = true;
    setPage(prev => ({
      ...(prev.session === session ? prev : emptyPage), session,
      loading: before === undefined, loadingMore: before !== undefined, error: "",
    }));
    try {
      const result = await circleChatService.wallPhotos(session.circleId, before);
      if (session.active && request === session.request) {
        setPage(prev => ({
          session, photos: before === undefined ? result.photos : [...prev.photos, ...result.photos],
          next: result.next, loading: false, loadingMore: false, error: "",
        }));
      }
    } catch {
      if (session.active && request === session.request) setPage(prev => ({
        ...(before === undefined ? emptyPage : prev), session, loading: false, loadingMore: false, error: "Couldn’t load the Circle Wall. Try again.",
      }));
    } finally {
      if (request === session.request) session.reading = false;
    }
  }, [session]);

  useEffect(() => {
    if (!session.circleId || !session.userId) return;
    session.active = true;
    void read();
    const refreshWhenVisible = () => { if (!document.hidden) void read(); };
    window.addEventListener("online", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const timer = window.setInterval(refreshWhenVisible, 50 * 60 * 1000);
    return () => {
      session.active = false;
      session.request++;
      if (!session.sending) releasePending(session);
      window.removeEventListener("online", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.clearInterval(timer);
    };
  }, [read, session]);

  const addPhoto = async (file: File): Promise<void> => {
    if (!session.active || !session.circleId || !session.userId) throw new Error("Choose a Circle first.");
    if (session.sending) throw new Error("A photo is already being shared.");
    session.sending = true;
    setUploadSession(session);
    try {
      // Reuse the message UUID and uploaded object if a reply was lost during publishing.
      if (session.pending?.file !== file) {
        releasePending(session);
        session.pending = { file, messageId: createUuid() };
      }
      const pending = session.pending;
      pending.path ??= await circleChatService.uploadImage(session.circleId, session.userId, file, "wall");
      if (!session.active) throw new Error("Your Circle changed.");
      pending.publishAttempted = true;
      await circleChatService.send(pending.messageId, session.circleId, WALL_PHOTO_MESSAGE, { imagePath: pending.path });
      session.pending = undefined;
      await read();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Couldn’t share your photo. Try again.";
      if (session.active) setPage(prev => ({ ...prev, error: message }));
      throw new Error(message);
    } finally {
      session.sending = false;
      if (!session.active) releasePending(session);
      setUploadSession(prev => prev === session ? null : prev);
    }
  };

  return {
    photos: current.photos, error: current.error,
    loading: Boolean(circleId && userId && (page.session !== session || current.loading)),
    loadingMore: current.loadingMore, hasMore: current.next !== null, adding: uploadSession === session,
    reload: () => { void read(); },
    loadMore: async () => { if (current.next !== null) await read(current.next); },
    addPhoto,
  };
}
