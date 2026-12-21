"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import { useAuthStore } from "../../stores/useAuthStore-v2";
import { useUserSearchStore } from "../../stores/useUserSearchStore";
import { useProfileDataStore } from "../../stores/profileDataStore";
import { Avatar } from "../ui/Avatar";
import {
  userService,
  type UserProfile,
} from "../../middleware/services/user.service";
import "./user-search-cinematic.css";

interface UserSearchScreenProps {
  onBack: () => void;
  onUserSelect: (userId: string) => void;
}

interface SearchHistoryEntry {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  lastSearchedAt: string;
  searchCount: number;
}

const SEARCH_HISTORY_LIMIT = 18;

function normalizeUser(user: UserProfile, cached?: {
  displayName?: string;
  username?: string;
  avatarUrl?: string;
}) {
  return {
    id: user.user_id || user.id,
    displayName: cached?.displayName || user.display_name || user.username,
    username: cached?.username || user.username,
    avatarUrl: cached?.avatarUrl || user.avatar_url || "",
    createdAt: user.created_at,
  };
}

function profileTime(value: unknown): number {
  if (!value) return 0;

  if (typeof value === "string" || typeof value === "number") {
    const time = new Date(value).getTime();
    return Number.isFinite(time) ? time : 0;
  }

  if (typeof value === "object") {
    const timestamp = value as {
      toDate?: () => Date;
      seconds?: number;
      nanoseconds?: number;
    };

    if (typeof timestamp.toDate === "function") {
      const time = timestamp.toDate().getTime();
      return Number.isFinite(time) ? time : 0;
    }

    if (typeof timestamp.seconds === "number") {
      return (
        timestamp.seconds * 1000 +
        Math.floor((timestamp.nanoseconds || 0) / 1000000)
      );
    }
  }

  return 0;
}

function profileCreatedTime(user: Partial<UserProfile> & { createdAt?: unknown }) {
  return profileTime(user.created_at ?? user.createdAt);
}

function compareRecentProfiles(a: UserProfile, b: UserProfile) {
  const timeDiff = profileCreatedTime(b) - profileCreatedTime(a);
  if (timeDiff !== 0) return timeDiff;

  return (a.user_id || a.id || "").localeCompare(b.user_id || b.id || "");
}

function getHistoryStorageKey(userId?: string) {
  return `dare-user-search-history:${userId || "guest"}`;
}

function readHistory(userId?: string): SearchHistoryEntry[] {
  if (typeof window === "undefined") return [];

  try {
    const stored = window.localStorage.getItem(getHistoryStorageKey(userId));
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (entry): entry is SearchHistoryEntry =>
        entry &&
        typeof entry.userId === "string" &&
        typeof entry.username === "string" &&
        typeof entry.displayName === "string" &&
        typeof entry.lastSearchedAt === "string" &&
        typeof entry.searchCount === "number",
    );
  } catch {
    return [];
  }
}

function writeHistory(userId: string | undefined, history: SearchHistoryEntry[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    getHistoryStorageKey(userId),
    JSON.stringify(history.slice(0, SEARCH_HISTORY_LIMIT)),
  );
}

export function UserSearchScreen({
  onBack,
  onUserSelect,
}: UserSearchScreenProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [publicUsers, setPublicUsers] = useState<UserProfile[]>([]);
  const [history, setHistory] = useState<SearchHistoryEntry[]>([]);
  const [isLoadingSuggestions, setIsLoadingSuggestions] = useState(true);
  const { searchUsers, searchResults, isSearching, error, clearSearch } =
    useUserSearchStore();
  const { user: currentUser } = useAuthStore();
  const searchProfiles = useProfileDataStore((s) => s.userProfiles);

  useEffect(() => {
    setHistory(readHistory(currentUser?.id));
  }, [currentUser?.id]);

  useEffect(() => {
    let isMounted = true;

    const loadSuggestions = async () => {
      setIsLoadingSuggestions(true);
      try {
        const publicProfiles = await userService.getPublicProfiles();
        if (!isMounted) return;

        const filtered = publicProfiles
          .filter((profile) => {
            const profileId = profile.user_id || profile.id;
            return profileId && profileId !== currentUser?.id;
          })
          .sort(compareRecentProfiles);

        setPublicUsers(filtered);
      } finally {
        if (isMounted) {
          setIsLoadingSuggestions(false);
        }
      }
    };

    void loadSuggestions();

    return () => {
      isMounted = false;
    };
  }, [currentUser?.id]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      if (searchQuery.trim()) {
        void searchUsers(searchQuery);
      } else {
        clearSearch();
      }
    }, 250);

    return () => window.clearTimeout(timeoutId);
  }, [searchQuery, searchUsers, clearSearch]);

  const frequentSearches = useMemo(
    () =>
      [...history]
        .sort((a, b) => {
          if (b.searchCount !== a.searchCount) {
            return b.searchCount - a.searchCount;
          }

          return (
            new Date(b.lastSearchedAt).getTime() -
            new Date(a.lastSearchedAt).getTime()
          );
        })
        .slice(0, 6),
    [history],
  );

  const publicUserLookup = useMemo(() => {
    const lookup = new Map<string, UserProfile>();

    publicUsers.forEach((user) => {
      const userId = user.user_id || user.id;
      if (userId) {
        lookup.set(userId, user);
      }
    });

    return lookup;
  }, [publicUsers]);

  const newcomerSuggestions = useMemo(() => {
    return publicUsers
      .filter((user) => Boolean(user.user_id || user.id))
      .slice(0, 6);
  }, [publicUsers]);

  const frequentSearchProfiles = useMemo(
    () =>
      frequentSearches.map((entry) => {
        const liveProfile = publicUserLookup.get(entry.userId);
        const cachedProfile = searchProfiles[entry.userId];

        if (liveProfile) {
          const resolvedUser = normalizeUser(liveProfile, cachedProfile);
          return {
            userId: resolvedUser.id,
            displayName: resolvedUser.displayName,
            username: resolvedUser.username,
            avatarUrl: resolvedUser.avatarUrl,
            searchCount: entry.searchCount,
          };
        }

        return entry;
      }),
    [frequentSearches, publicUserLookup, searchProfiles],
  );

  const saveSearchHistory = (user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  }) => {
    const now = new Date().toISOString();
    const nextHistory = (() => {
      const previous = readHistory(currentUser?.id);
      const existing = previous.find((entry) => entry.userId === user.id);
      const updatedEntry: SearchHistoryEntry = {
        userId: user.id,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        lastSearchedAt: now,
        searchCount: existing ? existing.searchCount + 1 : 1,
      };

      return [
        updatedEntry,
        ...previous.filter((entry) => entry.userId !== user.id),
      ].slice(0, SEARCH_HISTORY_LIMIT);
    })();

    writeHistory(currentUser?.id, nextHistory);
    setHistory(nextHistory);
  };

  const handleUserClick = (user: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string;
  }) => {
    saveSearchHistory(user);
    onUserSelect(user.id);
  };

  const UserRow = ({
    user,
    subtitle,
    badge,
  }: {
    user: {
      id: string;
      displayName: string;
      username: string;
      avatarUrl: string;
    };
    subtitle?: string;
    badge?: string;
  }) => (
    <div className="user-search-person group">
      <button
        onClick={() => handleUserClick(user)}
        className="user-search-person-button"
      >
        <span className="user-search-avatar">
          <Avatar
            src={user.avatarUrl}
            alt={user.displayName}
            size={56}
            userId={user.id}
            username={user.username}
          />
        </span>
        <span className="user-search-person-copy">
          <span className="user-search-person-heading">
            <span className="user-search-person-name">
              {user.displayName}
            </span>
            {badge ? (
              <span className="user-search-badge">
                {badge}
              </span>
            ) : null}
          </span>
          <span className="user-search-handle">
            @{user.username.replace(/^@/, "")}
          </span>
          {subtitle ? (
            <span className="user-search-subtitle">
              {subtitle}
            </span>
          ) : null}
        </span>
        <span className="user-search-open" aria-hidden="true">Open</span>
      </button>
    </div>
  );

  const NewcomerCard = ({
    user,
  }: {
    user: {
      id: string;
      displayName: string;
      username: string;
      avatarUrl: string;
    };
  }) => (
    <button
      type="button"
      className="user-search-newcomer"
      onClick={() => handleUserClick(user)}
      aria-label={`Open ${user.displayName}'s profile`}
    >
      <span className="user-search-newcomer-photo">
        <Avatar
          src={user.avatarUrl}
          alt={user.displayName}
          size={112}
          userId={user.id}
          username={user.username}
        />
      </span>
      <span className="user-search-newcomer-copy">
        <strong>{user.displayName}</strong>
        <small>@{user.username.replace(/^@/, "")}</small>
      </span>
      <span className="user-search-newcomer-action" aria-hidden="true">View</span>
    </button>
  );

  const SectionHeader = ({
    icon,
    title,
  }: {
    icon: React.ReactNode;
    title: string;
  }) => (
    <div className="user-search-section-heading">
      <div className="user-search-section-title">
        <div className="user-search-section-icon">
          {icon}
        </div>
        <div>
          <h2>
            {title}
          </h2>
        </div>
      </div>
    </div>
  );

  return (
    <div className="screen-container user-search-screen">
      <div
        className="user-search-scroll custom-scrollbar"
        style={{
          paddingTop: "calc(var(--safe-area-top) + 12px)",
          paddingBottom: "calc(var(--bottom-nav-total-height) + 24px)",
          WebkitOverflowScrolling: "touch",
          overscrollBehaviorY: "contain",
        }}
      >
        <header className="user-search-header">
          <div className="user-search-header-row">
            <button
              onClick={onBack}
              className="user-search-back"
              aria-label="Back"
            >
              <ArrowLeft size={21} />
            </button>
            <span className="user-search-kicker">YOUR PEOPLE</span>
          </div>
          <div className="user-search-title-row">
            <h1>Find your people.</h1>
            <Users size={25} aria-hidden="true" />
          </div>
          <p>Search DARE by name or @username.</p>
        </header>

        <div className="user-search-field-shell">
          <div className="user-search-field">
            <Search size={19} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by username or display name"
              aria-label="Search people"
            />
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="user-search-clear"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            ) : null}
          </div>
        </div>

        {error ? (
          <div className="mb-4 rounded-[20px] border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-200">
            {error}
          </div>
        ) : null}

        {isSearching ? (
          <div className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="animate-pulse rounded-[26px] border border-white/8 bg-white/[0.035] px-4 py-4"
              >
                <div className="flex items-center gap-3">
                  <div className="h-[56px] w-[56px] rounded-full bg-white/8" />
                  <div className="flex-1">
                    <div className="mb-2 h-4 w-32 rounded-full bg-white/8" />
                    <div className="h-3 w-24 rounded-full bg-white/8" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : searchQuery.trim() ? (
          searchResults.length > 0 ? (
            <div className="space-y-5">
              <div className="user-search-result-count" role="status">
                {searchResults.length}{" "}
                {searchResults.length === 1 ? "person" : "people"} for “{searchQuery}”
              </div>

              <div className="space-y-3">
                {searchResults.map((user) => {
                  const cached = searchProfiles[user.id];
                  const resolvedUser = normalizeUser(user, cached);

                  return (
                    <UserRow
                      key={resolvedUser.id}
                      user={resolvedUser}
                      subtitle="Tap to open profile"
                    />
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="user-search-empty">
              <div className="user-search-empty-icon">
                <User size={28} />
              </div>
              <p>
                No users found for “{searchQuery}”
              </p>
              <span>
                Try another name or username.
              </span>
            </div>
          )
        ) : (
          <div className="space-y-6">
            <div>
              <SectionHeader
                icon={<Users size={15} />}
                title="New on DARE"
              />
              <p className="user-search-section-copy">Fresh faces in the wider DARE orbit.</p>
              <div className="user-search-newcomer-rail">
                {newcomerSuggestions.length > 0 ? (
                  newcomerSuggestions.map((user) => {
                    const cached = searchProfiles[user.id];
                    const resolvedUser = normalizeUser(user, cached);

                    return (
                      <NewcomerCard
                        key={resolvedUser.id}
                        user={resolvedUser}
                      />
                    );
                  })
                ) : (
                  <div className="user-search-section-empty">
                    {isLoadingSuggestions
                      ? "Looking for new faces…"
                      : "New people will appear here as they join DARE."}
                  </div>
                )}
              </div>
            </div>

            <div>
              <SectionHeader
                icon={<Search size={16} />}
                title="Your regulars"
              />
              <p className="user-search-section-copy">Profiles you return to most.</p>
              <div className="space-y-3">
                {frequentSearchProfiles.length > 0 ? (
                  frequentSearchProfiles.map((entry) => (
                    <UserRow
                      key={entry.userId}
                      user={{
                        id: entry.userId,
                        displayName: entry.displayName,
                        username: entry.username,
                        avatarUrl: entry.avatarUrl,
                      }}
                      subtitle={`Opened ${entry.searchCount} time${entry.searchCount > 1 ? "s" : ""}`}
                      badge="Frequent"
                    />
                  ))
                ) : (
                  <div className="user-search-section-empty">
                    Profiles you open most will surface here after a little usage.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
