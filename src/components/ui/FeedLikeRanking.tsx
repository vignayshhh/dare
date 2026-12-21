import { Heart } from "lucide-react";
import { Avatar } from "./Avatar";
import styles from "./FeedLikeRanking.module.css";

export type FeedLikeRankingEntry = {
  userId: string;
  name: string;
  username: string;
  avatar: string;
  tapCount: number;
};

const countFormat = new Intl.NumberFormat("en");

function displayName(entry: FeedLikeRankingEntry) {
  return entry.name?.trim() || entry.username?.trim().replace(/^@/, "") || "Someone";
}

export function FeedLikeRanking({ entries, onOpenProfile }: {
  entries: readonly FeedLikeRankingEntry[];
  onOpenProfile?: (userId: string) => void;
}) {
  const leader = entries[0];
  if (!leader) return null;

  const leaders = entries.filter((entry) => entry.tapCount === leader.tapCount);
  const hasTie = leaders.length > 1;
  let rank = 1;

  return (
    <section className={styles.ranking} aria-label="Likes ranking">
      <div className={styles.leader}>
        {!hasTie && leader.avatar && (
          <img
            key={leader.avatar}
            className={styles.leaderBackdrop}
            src={leader.avatar}
            alt=""
            decoding="async"
            onError={(event) => { event.currentTarget.hidden = true; }}
          />
        )}
        <span className={styles.leaderCopy}>
          <span className={styles.leaderLabel}>
            <Heart size={12} fill="currentColor" aria-hidden="true" />
            {hasTie ? "Tied for first" : "Top tapper"}
          </span>
          <strong>{hasTie ? `${leaders.length} friends share the lead` : displayName(leader)}</strong>
          <span className={styles.leaderScore}>
            {countFormat.format(leader.tapCount)}×
          </span>
        </span>
        <span className={styles.leaderPortraits} data-tied={hasTie || undefined} aria-hidden="true">
          {leaders.slice(0, 3).map((entry) => (
            <span className={styles.leaderPortrait} key={entry.userId}>
              <Avatar
                src={entry.avatar}
                alt=""
                size={hasTie ? 41 : 84}
                userId={entry.userId}
                fallbackText={displayName(entry)}
                disableRealtime
              />
            </span>
          ))}
        </span>
      </div>

      <ol className={styles.list} role="list">
        {entries.map((entry, index) => {
          if (index > 0 && entry.tapCount !== entries[index - 1].tapCount) rank = index + 1;
          const name = displayName(entry);
          const count = countFormat.format(entry.tapCount);
          const line = `${name} liked ${count} ${entry.tapCount === 1 ? "time" : "times"}`;
          const profile = (
            <>
              <span className={styles.avatar} aria-hidden="true">
                <Avatar src={entry.avatar} alt="" size={52} userId={entry.userId} fallbackText={name} disableRealtime />
              </span>
              <span className={styles.line}>
                <strong>{name}</strong> liked {count} {entry.tapCount === 1 ? "time" : "times"}
              </span>
            </>
          );

          return (
            <li className={styles.row} key={entry.userId}>
              <span className={styles.rank} aria-label={`Rank ${rank}`}>{rank}</span>
              {onOpenProfile ? (
                <button type="button" className={styles.profile} aria-label={`${line}. Open profile`} onClick={() => onOpenProfile(entry.userId)}>
                  {profile}
                </button>
              ) : <span className={styles.profile}>{profile}</span>}
              <span className={styles.score} aria-hidden="true"><Heart size={13} fill="currentColor" />{count}×</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
