# DARE — Play-first UI v3

25 October 2026. Ten individual screen images generated with the built-in image-generation tool using the imagegen and imagegen-frontend-mobile skills.

This set visualizes the revised recommendation after the navigation research discussion. It supersedes the navigation in the earlier bundled v2 mockups. These are reviewable visual concepts; application code was not changed for this task.

## Revised navigation

**Feed · Play · Create (+) · Chats · Plans**

- Play has a labelled bottom-navigation destination.
- Play contains distinct **Cards** and **Dares** views.
- Feed focuses on friends' posts and meaningful shared results, with a small entry to pending activity.
- Circle is reached from the selected group's menu through **Open Circle**.
- Jail remains permanently accessible from the Feed header. Activity and Profile are also in that header.
- The old header Play shortcut and Feed All/Moments/Play strip are removed.
- Plans retains its own collection and event detail. Its bottom-tab prominence is the proposed layout to test, not a proven retention result.

## Screen guide

| Image | Entry | What it demonstrates |
|---|---|---|
| [Feed — moments, with Play one tap away](01-feed.png) | Feed tab | Friends' moments first. Permanent Jail icon and existing Multi-like badge. A compact entry to pending Plays; no duplicated Cards feed or All/Moments/Play filter strip. |
| [Play — focused Cards view](02-play-cards.png) | Play tab → Cards | A dedicated destination for Predictions, Truths, Verdicts, Deals, Promises and Rumours. Type/status filters; each mechanic keeps its own actions. |
| [Play — Dares has its own workflow](03-play-dares.png) | Play tab → Dares | For me / Sent / Finished. Pending and accepted challenges remain findable outside Feed. |
| [Dare detail — acceptance, proof and review](04-dare-detail.png) | Play → Dares → Open dare / Add proof | Acceptance, proof, review, audience and record/upload actions. Same detail opens from a linked event. |
| [Prediction detail — calls, context and outcome](05-prediction-detail.png) | Play → Cards → Open prediction | Source message, calls, attached Deal, outcome and replies. Different workflow from a Dare. |
| [Plans — quick hangouts, events and birthdays](06-plans.png) | Plans tab | Upcoming / Now / Past. RSVP, event detail, birthdays and quick-plan entry. |
| [Event detail — the same plan, wherever you open it](07-event-detail.png) | Plans → Friday noodles; or a contextual link | Before / During / After. The shown Before state links to the existing Prediction and Dare details. |
| [Chats — connected to Play, Plans and Jail](08-chats.png) | Chats tab | Conversation and presence, with compact Play/Plan/Jail entry points. Revised bottom navigation. |
| [Circle access — from the group selector](09-circle-menu.png) | Selected group name → Your circles | Open Circle gives access to members, memories and settings. Circle is no longer a bottom tab. |
| [Create — all seven named mechanics remain](10-create.png) | Create (+) → Play | Share / Play / Plan modes. All seven names remain visible: Prediction, Dare, Verdict, Truth, Deal, Promise and Rumour. |

## Follow the connections

1. **01 → 02:** Feed offers a compact entry, while Play holds the complete Cards collection.
2. **02 ↔ 03:** Cards and Dares are separate views within the same primary destination.
3. **03 → 04:** A Dare has an acceptance/proof/review workflow.
4. **02 → 05:** A Prediction has calls, an outcome and optional linked agreement.
5. **06 → 07 → 04 or 05:** An event links to those same details rather than creating duplicate activities.
6. **01 → 09:** Circle members, memories and settings remain reachable without occupying a bottom tab.
7. **10:** A shared starting point preserves the seven distinct creation types.

## What is preserved

- Photo-headed stickmen, colored identity rings and simple rounded-bar bodies.
- The existing circular Multi-like sticker over media and separate unique-friend counts.
- Permanent Feed-header Jail access and contextual Jail access in chat.
- The named interactions and their different rules.
- Birthday board and party entry.
- Before / During / After event chapters.

The previous [Jail voting](../bundled-ui-v2-2026-10-25/10-jail-case.png), [cell](../bundled-ui-v2-2026-10-25/11-jail-cell.png) and [release](../bundled-ui-v2-2026-10-25/12-jail-release.png) concepts remain complementary detail references. The earlier [Likes sheet](../bundled-ui-v2-2026-10-25/02-multilike-sheet.png) remains a behavior reference, although its dimmed background uses the superseded navigation.

## Review scope

Generated raster concepts show intended hierarchy and workflows. Implementations should reuse the actual StickmanBody, CourtStickman and LikeTapBadge assets/components. Small icon and character-rendering differences between generated images are illustrative, not proposed replacements for the established asset system.

Names, photographs, counts and dates are fictional examples. Different images may show different moments in the group's activity. Privacy wording and audience controls shown here are proposed behavior, not a verification of deployed access controls. This set does not cover every composer, state, error or accessibility treatment.

[Exact generation prompts](prompts.json) are included with the shared visual specification, references and revision history.

