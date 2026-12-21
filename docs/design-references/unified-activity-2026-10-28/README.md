# Unified Activity concepts — 28 October 2026

Three full-size mobile concepts generated with the built-in image generator:
- [Social](01-social.png)
- [Play — Received](02-play-received.png)
- [Play — Sent](03-play-sent.png)

These are product design concepts, not implemented app changes. Fictional people, activity and counts illustrate the states. The approved Verdict direction below is recorded separately from the proposed Activity design. Earlier mockups with a Dare review phase are obsolete.

## Agreed Verdict direction
The user explicitly finalised media Verdicts as an optional Stories interaction and a Circle-chat poll format.
- No dedicated Verdicts bottom-navigation entry.
- No automatic media Verdict insertion into the intimate photo Feed.
- Story composer: media → optional Poll → question and two choices → audience.
- Circle chat: attachment menu → Poll → optional media.
- Posting a poll does not automatically send everyone a personal opinion-request notification.
- Explicitly asking selected friends creates an opinion request; opening it lands on the specific Story.
- Story opinion requests belong in Activity → Social.
- Chat polls follow chat notification settings.
- A shared poll reference preserves its vote totals and audience; sharing does not silently republish private content.
- Preserve change/undo voting. Existing reactions and Multi-like do not multiply voting weight.

## Existing implementation inspected
- src/components/screens/AlertsScreen.tsx: main/dare modes; D and bell header controls; Social in main; Personal/Friends under dare. Groups reactions and routes personal actions to separate Received/Sent screens.
- src/components/screens/DaresReceivedScreen.tsx: Received/Sent collection, actionable Dare and Truth cards, Prediction mentions and embedded InteractionInbox. Truth and direct Dare responses have no completion timers.
- src/components/circles/InteractionInbox.tsx: pending Deal and Promise confirmations.
- The current code still contains legacy Dare review paths. The user's no-review lifecycle governs these concepts.

## Proposed Activity structure
One account-wide screen opened through the existing Feed header Activity icon.
- Header: Back, Activity, overflow.
- Main capsule: Social / Play.
- Under Play only: smaller Received / Sent capsule and All types filter.
- All types offers Dares, Truths, Predictions, Deals, Promises, and relevant Rumour requests as supported; no new mandatory taxonomy screen.
- Play is the recommended label rather than Dares because the existing inbox already contains several interaction types. This is a naming recommendation, not a user-approved rename.
- No additional bottom-navigation item. Back returns to the invoking surface.

## Social
- Needs you: explicitly targeted Story opinion requests, friend/Circle invitations, relevant Jail case participation and actionable plan invitations.
- Today / Yesterday: grouped Multi-like activity, replies, mentions, plan updates and friends' completed Dares.
- Personal received/sent challenge state changes belong in Play; friends' activity in which the viewer is not a participant belongs in Social.
- Jail remains accessible through its permanent Feed header icon. Its Social case link does not replace that entry.

## Play — Received
- Requests addressed to the viewer and accepted work that still needs completion.
- New Dare: Accept / Pass.
- Accepted Dare: Add proof; show actual remaining time.
- Truth: Answer / Pass.
- Prediction mentions and Deal/Promise confirmations keep their proper detail destinations and semantics.
- Needs you persists until acted on; Earlier contains completed, passed, cancelled or expired records.
- The screen shows two Dares and one Truth to demonstrate why Play is broader than Dares.
- Community challenges keep their existing rooms; actionable proof reminders can link to those rooms without adding a new top-level inbox.

## Play — Sent
- Items initiated by the viewer.
- Awaiting reply, Accepted and Completed are distinct states.
- Completed Dare: View proof, never Review/Approve.
- Received/Sent indicate the viewer's role in the underlying interaction, not who sent the latest notification.
- Show one current-state record per underlying interaction; open its detail for history.

## State and notification rules
- Reading an item clears its unread state, not its unfinished task.
- Mark all read does not dismiss active requests.
- Main-tab dots indicate unread updates; open counts indicate unfinished items. These are distinct.
- Remember selected mode, secondary filter and scroll position.
- Notification deep links open the matching mode and item.
- Keep request audience and originating Circle visible.
- No Dare review phase: receive → accept → complete/upload proof → completed.
- Aggregate reaction bursts. Do not create one row per Multi-like tap.

## Visual direction
Same dark, warm-green-black DARE palette, off-white type and soft mint actions as the earlier references. Photo-headed bar-body stickmen remain the sender identity. The Social thumbnail preserves the circular, tilted Multi-like medallion rather than a generic heart pill.

The three images are alternate states of the same Activity surface. Generation may introduce minor colour/portrait differences; the written state rules define intended behaviour. Full prompts are in prompts.json.

