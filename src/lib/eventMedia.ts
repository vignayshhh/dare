import { buildLocalMediaPreview, uploadOptimizedMedia, type LocalMediaPreview, type MediaKind, type UploadedMediaAsset } from "@/utils/mediaUpload";

export const EVENT_MEDIA_MAX_BYTES = 100 * 1024 * 1024;
export const EVENT_VOICE_MAX_BYTES = 10 * 1024 * 1024;
export const EVENT_VOICE_MAX_SECONDS = 60;

export type EventMediaKind = "image" | "video" | "audio";
export type EventMediaContribution = {
  file: File;
  kind: EventMediaKind;
  caption?: string;
  durationSeconds?: number;
};

export function mediaKindForFile(file: File): EventMediaKind | null {
  if (file.type.startsWith("image/")) return "image";
  if (file.type.startsWith("video/")) return "video";
  if (file.type.startsWith("audio/")) return "audio";
  return null;
}

export function validateEventMedia(file: File, kind = mediaKindForFile(file)): string | null {
  if (!kind) return "Choose an image, video, or audio file.";
  const max = kind === "audio" ? EVENT_VOICE_MAX_BYTES : EVENT_MEDIA_MAX_BYTES;
  if (file.size > max) return `This ${kind} must be smaller than ${Math.round(max / 1024 / 1024)} MB.`;
  return null;
}

export async function createEventMediaPreview(file: File): Promise<LocalMediaPreview> {
  const kind = mediaKindForFile(file);
  const error = validateEventMedia(file, kind);
  if (error) throw new Error(error);
  // The feed uploader already provides safe image/video/audio previews and
  // signature checks; the context is intentionally reused until the backend
  // exposes a dedicated Event bucket.
  return buildLocalMediaPreview(file, "event");
}

export async function uploadEventMedia(file: File, userId: string): Promise<UploadedMediaAsset> {
  const kind = mediaKindForFile(file);
  const error = validateEventMedia(file, kind);
  if (error) throw new Error(error);
  return uploadOptimizedMedia({ source: file, userId, context: "event", mediaKind: kind as MediaKind });
}
