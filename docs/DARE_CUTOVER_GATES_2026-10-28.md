# DARE aggregation cutover gates

The app implementation is ready for staged release. These gates are not
performed automatically.

1. Apply pending migrations to a disposable Supabase project and run Story/chat
   Poll and Activity smoke tests with accounts in separate Circles.
2. Confirm an unvoted Poll viewer cannot obtain totals through REST, RPC, table
   access, cache, or realtime. Test jail restrictions and Story expiry/manual
   deletion.
3. If `20261218000000_hosted_polls.sql` already ran in a shared environment,
   include `20261223000000_hosted_poll_compatibility.sql`; never rely on
   edited migration history.
4. Run [the legacy cleanup inventory](../scripts/supabase/review-legacy-verdict-cleanup.sql).
   It is read-only. Require a backup and explicit row-count approval before its
   bounded executor is ever uncommented.
5. After migration deployment, verify Activity, Polls, and the hourly
   play-lifecycle cron in a non-production Circle.

No production migration, cleanup, or data deletion was executed by this work.
