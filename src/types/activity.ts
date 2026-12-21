/** Canonical, Circle-scoped Activity transport contract. */
export type ActivitySection = "social" | "play";
export type ActivityDirection = "received" | "sent";
export type ActivityPlayKind = "dare" | "truth" | "prediction" | "deal" | "promise";
export type ActivityPlayStatus = "needs_you" | "in_progress" | "attention" | "ongoing" | "earlier";

export type ActivityPlayItem = {
  key: string;
  kind: ActivityPlayKind;
  interactionId: string;
  direction: ActivityDirection;
  status: ActivityPlayStatus;
  title: string;
  detail?: string;
  actorName?: string;
  actorAvatar?: string;
  actorId?: string;
  updatedAt: string;
  unread: boolean;
  progress?: { accepted: number; total: number; declined?: number };
  actionLabel?: string;
};

export type ActivitySocialItem = {
  key: string;
  id: string;
  type: string;
  message: string;
  createdAt: string;
  unread: boolean;
  metadata: Record<string, unknown>;
  actorId?: string;
};

export type ActivityPage<T> = {
  items: T[];
  unreadCount: number;
  hasMore: boolean;
};
