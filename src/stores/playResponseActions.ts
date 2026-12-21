import { dareService } from "@/middleware/services/service-factory";
import { uploadOptimizedMedia, type MediaKind } from "@/utils/mediaUpload";

// Response screens use this action boundary rather than reaching into repositories.
export const playResponseActions = {
  async loadDare(id: string) {
    const result = await dareService.getDareById(id);
    if (!result.success || !result.dare) throw new Error(result.error || "This dare could not be loaded.");
    return result.dare;
  },
  async acceptDare(id: string, userId: string) {
    const result = await dareService.acceptDare(id, userId);
    if (!result.success || !result.dare) throw new Error(result.error || "Could not accept this dare. Try again.");
    return result.dare;
  },
  async passDare(id: string, userId: string) {
    const result = await dareService.chickenOut(id, userId);
    if (!result.success) throw new Error(result.error || "Could not pass this dare. Try again.");
  },
  async uploadProof(userId: string, media: { blob: Blob; type: MediaKind; cover?: Blob }) {
    const asset = await uploadOptimizedMedia({ source: media.blob, userId, context: "dare-proof", mediaKind: media.type, fileName: `dare-proof-${Date.now()}` });
    const thumbnail = media.cover ? await uploadOptimizedMedia({ source: media.cover, userId, context: "dare-proof", mediaKind: "image", fileName: `dare-cover-${Date.now()}` }) : undefined;
    return { type: media.type, url: asset.url, thumbnail: thumbnail?.url };
  },
  async submitDare(id: string, userId: string, media: { blob: Blob; type: MediaKind; cover?: Blob }) {
    const proof = await this.uploadProof(userId, media);
    const result = await dareService.submitProof(id, userId, proof.url, proof.type === "image" ? "PHOTO" : proof.type === "video" ? "VIDEO" : "TEXT", proof.thumbnail);
    if (!result.success) throw new Error(result.error || "Your proof could not be sent. Please retry.");
  },
};
