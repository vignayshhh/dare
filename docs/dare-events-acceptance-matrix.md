# Dare Events acceptance matrix

This matrix maps the 37 first implementation checks in the Dare Events specification to the current implementation. “Verified” means there is a source path plus automated or database evidence. Visual acceptance still benefits from an authenticated browser session when one is available.

| Area | Requirement | Evidence | Status |
|---|---|---|---|
| Creation/discovery | Events section on Circle | `CircleEventsExperience.tsx`, Circle Events entrypoint | Verified |
| Creation/discovery | Create entrypoint and empty state | `CircleEventsExperience.tsx` create CTA and empty state | Verified |
| Creation/discovery | Name, cover, event type | create form; default cover and upload path; `create_circle_event` | Verified |
| Creation/discovery | Date, start, optional end | create form; schedule validation RPC | Verified |
| Creation/discovery | Optional location and description | create form and details RPC | Verified |
| Creation/discovery | Active Circle selected automatically | Circle passes `circle.id`; API requires `x-circle-id` | Verified |
| Creation/discovery | Review and create confirmation | in-app confirmation before RPC; structured review sheet remains partial | Partial |
| Creation/discovery | Invitations and RSVP | creation fan-out alert, attendee rows, RSVP RPC/UI | Verified |
| Management | Persistent Hub and chapters | Before/During/After selector and detail route | Verified |
| Management | Attendance and RSVP management | categorized AttendancePanel and RSVP/readiness RPCs | Verified |
| Management | Edit Event details | Hub menu/attendance action and `update_circle_event_details` | Verified |
| Management | Postpone/change schedule | Hub action, no-date state, revision/history RPC | Verified |
| Management | Postpone without replacement date | `starts_at=null`, `postponed`, “date to be announced” | Verified |
| Management | Schedule change notifications | transition alert fan-out with old/new schedule payload | Verified |
| Management | Cancel with confirmation | explicit UI confirmation and cancelled lifecycle | Verified |
| Management | Preserve identity/interactions | additive lifecycle transition, stable event id, history | Verified |
| Confirmation/alerts | Creator request 24h before start | confirmation cron RPC and secured job route; browser push delivery remains deployment-dependent | Partial |
| Confirmation/alerts | Confirmation status in Hub | `confirmation` mapping and status label | Verified |
| Confirmation/alerts | Reminder when creator does not respond | hardened 6-hour reminder branch in `20261213000000` | Verified |
| Confirmation/alerts | Member alert for unconfirmed plan | `EVENT_UNCONFIRMED` fan-out in hardened confirmation RPC | Verified |
| Confirmation/alerts | Member concern/request | `circle_event_requests`, duplicate-open reuse, Hub action | Verified |
| Confirmation/alerts | Confirm/postpone/cancel alerts | transition alert fan-out and deduplication by event/revision | Verified |
| Confirmation/alerts | Reschedule-aware deadlines | schedule revision reset trigger and reminder query | Verified |
| Before/During | Unified activity stream | `circle_event_activities`, projections, ActivityList | Verified |
| Before/During | Photos, video, voice | media upload/preview and EventVoiceRecorder | Verified |
| Before/During | Dare/Truth/Prediction/Rumour/Deal/Promise | interaction creation surfaces inherit the active event context; activity kinds, projection triggers, outcome metadata; source-detail/reply UX remains partial | Partial |
| Before/During | Attendance and updates | attendance panel and event activity projections | Verified |
| Before/During | Transition preserves Before | lifecycle/chapter mapping; chapter query remains available | Verified |
| Before/During | Live media and interactions | During chapter and media/activity creation | Verified |
| Before/During | Delayed/postponed live handling | live postpone confirmation; lifecycle reset and retained history | Verified |
| After/memories | Explicit completion | organizer-only complete action with confirmation | Verified |
| After/memories | Confirmed outcomes only | outcome projection metadata and After filtering | Verified |
| After/memories | Unresolved interactions visible | unresolved activity records remain in stream | Verified |
| After/memories | Persistent three chapters | chapter selector remains after completion | Verified |
| After/memories | Optional Relive | `EventAfterExperience` recap flow | Verified |
| After/memories | Completed Events in Circle Memories | completed event/memory query and recent preview | Verified |
| After/memories | Original media/history preserved | event-linked activities and additive transitions | Verified |

## Verification commands

- `npm run type-check`
- `npm test -- --runInBand`
- `npm run build`
- `git diff --check`
- Linked Supabase schema/RLS/RPC checks after applying the Event migrations.

The lifecycle, persistence, permissions, projections, alert records, and preview flows are implemented and tested. The following product-level items remain partial and should not be treated as fully verified until their dedicated UX is added: browser-native push delivery from the server job, a structured multi-step create-review screen (the current flow uses an in-app confirmation), source-detail/reply actions on every activity card, and direct per-interaction outcome detail links in the After view. These are separate from the database and lifecycle guarantees already verified.
