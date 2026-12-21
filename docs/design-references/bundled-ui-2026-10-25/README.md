# DARE bundled mobile UI concepts

**Revision notice:** These are first-pass layout explorations. The founder's later direction requires the original photo-headed stickmen, the full Multi-like visual/motion system, and a permanent Feed-header Jail icon with a substantial Jail experience. See the [revised screen architecture](../../DARE_SCREEN_ARCHITECTURE_V2_2026-10-25.md), which supersedes the mascot treatment, Jail omission and root navigation here. Images are retained for comparison; they are not the approved visual specification.

Nine separate high-resolution concepts based on the existing DARE visual language and the agreed feature consolidation. Generated 25 October 2026 using the built-in image_gen tool and the imagegen-frontend-mobile skill. These are proposed visual states, not implemented screens or tested interactive prototypes. People, messages, dates and activities are fictional design content.

Root navigation: **Home · Chats · Create · Plans · Inbox**. Memories opens from the Circle header. Detail screens use a back action; creation uses a sheet or focused form. Keep existing dark surfaces, mint/peach accents, stickmen, linked chat interactions and event chapters.

| Screen | Bundling decision |
| --- | --- |
| [01 — Circle Home](01-circle-home.png) | Circle identity, presence, a pinned plan, a real moment, multi-like and one relevant prediction. |
| [02 — Circle chat](02-circle-chat.png) | Source message becomes an interactive prediction in the conversation. |
| [03 — Unified creation sheet](03-start-something.png) | Share / Play / Plan groups the old feature picker; Deal and Promise sit under commitments. |
| [04 — Prediction with an optional deal](04-prediction-and-deal.png) | Consistent prediction detail with source context, voting, consented Deal and replies. |
| [05 — Plan detail](05-friday-plan.png) | Event information, RSVP, Before / During / After, friend media and linked Play. |
| [06 — Prediction outcome](06-outcome.png) | A settled prediction returns a human outcome to the group and can become a memory. |
| [07 — Shared memories](07-memories.png) | One shared archive merges weekly highlights, friend moments, event recaps and outcomes. |
| [08 — Actionable Inbox](08-your-turn.png) | RSVPs, pending outcomes and agreement requests share one actionable Inbox. |
| [09 — Quick plan creation](09-quick-plan.png) | Routine planning starts with useful fields; cover artwork is optional. |

Suggested walkthrough: Home → Circle chat → Start something → Prediction → Plan → Outcome → Memories. Inbox and Quick plan illustrate supporting flows. The same circle and dinner plan carry the story across the set; Inbox also includes a separate trip prediction awaiting its creator's update.

Current references inspected: saved authenticated Home/Circle screenshots, event creation and Before screens, current BottomNavigation and ActionPicker source, the linked-interaction chat design reference and the chat direction preview. Earlier feature inspection informed the aggregation. No claim of fresh live-app verification.

Full prompts, common design system, source output locations and screen specifications are in [prompts.json](prompts.json). Every image was generated separately; Home served as the visual reference for the other eight to preserve device framing, palette and typography. Original generated outputs were preserved. No application code was changed.

