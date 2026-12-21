import "server-only";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { parseStoredStorageReference, refreshStoredMediaUrl } from "./storedMediaUrl";

/** Only a newly uploaded image owned by the author may be attached. */
export async function validateCardPhoto(value: unknown, ownerId: string): Promise<{ url: string; assetId: string } | undefined | null> {
  if (value === undefined || value === null || value === "") return undefined;
  const ref = parseStoredStorageReference(value);
  if (!ref || ref.bucket !== "post-media" || !ref.path.startsWith(`card-media/${ownerId}/`)) return null;
  const { data, error } = await (getSupabaseAdminClient() as any).from("media_assets")
    .select("id").eq("bucket", ref.bucket).eq("object_path", ref.path).eq("owner_id", ownerId).limit(1).maybeSingle();
  if (error || !data?.id) return null;
  return { url: value as string, assetId: data.id as string };
}

export async function attachCardPhoto(assetId: string, referenceType: string, referenceId: string): Promise<void> {
  const { error } = await (getSupabaseAdminClient() as any).rpc("attach_media_asset", {
    p_asset_id: assetId, p_reference_type: referenceType, p_reference_id: referenceId,
  });
  if (error) throw error;
}

export async function refreshCardPhoto<T extends { photoUrl?: string }>(post: T): Promise<T> {
  return typeof post.photoUrl === "string" && post.photoUrl
    ? { ...post, photoUrl: await refreshStoredMediaUrl(post.photoUrl) }
    : post;
}
