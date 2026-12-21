# DARE — revised screen concepts

Generated 25 October 2026 using the built-in image-generation tool and the imagegen / imagegen-frontend-mobile skills.

This is the revised image set for the [screen architecture](../../DARE_SCREEN_ARCHITECTURE_V2_2026-10-25.md). It supersedes the first bundled-UI concept set. The deliverable is design reference imagery; no application source was changed for this image task.

## Navigation

**Feed · Chats · Create (+) · Plans · Circle**

Feed header: **Jail · Play · dare · Activity · Profile avatar**. Jail is always present in this header. Activity is reached through the header, rather than a bottom tab.

## Screens

| Screen | Entry point | What the image explains |
|---|---|---|
| [Feed: Jail, stickmen and Multi-like](01-feed.png) | Feed tab | Permanent Jail and Play header shortcuts; original photo-headed character language; circular Multi-like sticker. |
| [Multi-like: individual counts](02-multilike-sheet.png) | Feed → badge or liked-by count | Unique people and individual tap counts remain distinct. |
| [Multi-like: the 50-tap character moment](03-multilike-celebration.png) | Feed → 50-tap milestone | The post author's avatar becomes the dancing stickman; static illustration of a motion state. |
| [Create: clear feature choices](04-create-play.png) | Create (+) → Play | Prediction, Dare, Verdict, Truth, Deal, Promise and Rumour remain named choices. Share and Plan are sibling modes. |
| [Play: one collection, distinct mechanics](05-play.png) | Feed → target icon; or Circle → Play | Open / Needs an update / Finished. A Prediction can carry an agreed Deal; Dares and Rumours keep distinct cards. |
| [Chats: people first, group context close by](06-chats.png) | Chats tab | Who's around, Circle chat, linked Play/Plan/Jail context, then direct messages. |
| [Plans: focused on the next hangout](07-plans.png) | Plans tab | Upcoming / Now / Past; visible RSVP; birthdays retain their Birthday board and party entry. |
| [Circle: the group and its memories](08-circle.png) | Circle tab | Members, invitations, shared memories, Play, past plans, Jail history and Circle settings. |
| [Activity: one place for your turn](09-activity.png) | Feed → heart-with-dot Activity icon | Your turn / Reactions / Circle updates. Actionable requests are gathered here. |
| [Jail: the group decides](10-jail-case.png) | Feed → Jail → pending case | Charge, original message, defence and Send/Forgive voting. Three Send votes; four required in the six-member example. |
| [Jail: visit the cell](11-jail-cell.png) | Feed → Jail → occupied cell | Visitor state: countdown, notes, rose, hug, paper ball, tap bars and diary. |
| [Jail: the welcome-back moment](12-jail-release.png) | Jail → sentence completes | Chat restored, welcome-back reply, diary and an option to save the case to memories. |
| [Inside a plan: before, during and after](13-plan-detail.png) | Plans → Friday noodles | Before / During / After. The shown Before state connects RSVP, relevant Plays, directions and Circle chat. |

## Read the flows together

- Multi-like: **01 → 02**, with **03** showing the 50-tap celebration.
- Play creation and collection: **04 → 05**. Seven distinct mechanics share one entry point.
- Jail: **01 → 10 → 11 → 12**. These are different moments in a case, not simultaneous state.
- Plans: **07 → 13**. Birthdays stay inside Plans with their dedicated board and party experience.
- Group context: **06 Chats**, **08 Circle**, and **09 Activity** serve conversation, shared identity/archive, and actions respectively.

## Asset and behavior fidelity

Preserve the actual existing `StickmanBody`, `CourtStickman`, and `LikeTapBadge` components when implementing. Generated characters illustrate the circular photographic head and simple rounded-bar body language; they are not replacement production assets. The media badge remains circular, layered and slightly tilted, with a heart over the per-person count. Unique liker count remains separate.

Jail examples retain a one-hour sentence and the six-member vote threshold of four Send votes. The occupied-cell image is the visitor view. The release screen is a later state, with group-chat participation restored. Shared visitor state, cell messages, and the revised presentation are product proposals, not claims of completed implementation.

The 13 images cover the main bundled destinations and key signature interactions. They are not an exhaustive state matrix for every composer, modal, empty state, accessibility state or error.

## Files

- 13 full-resolution PNG images, one screen per file.
- [Exact prompt set](prompts.json), including the shared visual specification and source reference paths.
- [Complete screen architecture](../../DARE_SCREEN_ARCHITECTURE_V2_2026-10-25.md) for names, behavior, placement and reasoning.

Illustrative names, photographs, dates and content are mock data. Some images depict different moments in the same example group's story.

