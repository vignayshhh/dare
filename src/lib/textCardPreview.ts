const TEXT_PREVIEW_KINDS = {
  "local-prediction-card-preview": "prediction",
  "local-promise-tug-preview": "promise",
  "local-deal-card-preview": "deal",
  "local-rumour-card-preview": "rumour",
  "local-custom-card-preview": "custom",
  "local-truth-card-preview": "truth",
  "local-rumour-unsourced-preview": "rumour",
  "local-custom-empty-preview": "custom",
  "local-deal-source-preview": "deal",
} as const;

/** Shared fixed-layout treatment for preview fixtures and published text cards. */
export function getCinematicTextPreviewKind(id: string, photoUrl?: string | null, publishedKind?: typeof TEXT_PREVIEW_KINDS[keyof typeof TEXT_PREVIEW_KINDS]) {
  if (photoUrl) return undefined;
  return TEXT_PREVIEW_KINDS[id as keyof typeof TEXT_PREVIEW_KINDS] || publishedKind;
}
