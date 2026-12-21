# DARE investor demo improvements

Audit date: 10 November 2026. Scope: the actual app signed in as QA A; no guest mode. **Audit and plans only. No main-screen changes are authorized.** Backend work is excluded. Earlier temporary interface edits were undone, and their implementation-specific tests were removed. All changes below are proposals for later review.

## Initial judgment, presented before changes

DARE has a recognizable visual identity and an interesting friend-group premise. The current QA account is not ready for unrestricted investor exploration. Its strongest moments are interrupted by test-record names, preview content that can appear live, resetting interactions, and unclear feature names. A focused, rehearsed walkthrough is a more credible near-term outcome than declaring the whole product finished.

## Priorities

| Priority | Problem and investor impact | Proposed change | Effort | Status |
| --- | --- | --- | --- | --- |
| P0 | At 320×568, the Promise statement overlaps its vote graphic and choices | Rebalance the card's readable content and controls for short phones | Medium | Proposed; screenshot evidence recorded |
| P0 | A sample comment disappears after closing its sheet; the interaction feels fake in the wrong way | Keep sample comments and share choices through reopening and navigation; agree on an explicit reset rule | Small | Proposed; defect observed |
| P0 | Sample Circle plans, memories and collections look like current group activity but cannot be opened as real items | Add visible example/concept labels without removing features | Small | Proposed |
| P0 | Some Circle content cannot load; a general error makes the whole Circle feel broken | Explain which feature is unavailable and leave working activity usable | Small | Proposed; do not claim Memories works |
| P0 | QA identifiers dominate real conversations and activity | Prepare a coherent content manifest and explicitly exclude QA records from the spoken demo route; preserve existing records | Medium | Demo preparation requirement; no records deleted or relabelled as organic activity |
| P0 | First-time visitors can mistake curated content for traction; feed labels are not visibly legible in the audited view | Label examples and state their status in the opening script | Small | Script proposed; interface change pending |
| P0 | The source post, Play card and result do not form one reliably demonstrated story | Prepare one connected scenario with a specific cast and outcome | Medium | Content plan written; not populated |
| P1 | Create says “Text Based Verdicts” while the destination is Play | Use “Play cards” consistently in Create and the feature guide | Small | Proposed |
| P1 | Closed Truth/custom cards can remain in Upcoming | Reflect existing closure information in the visible lifecycle filters | Small | Proposed; full closed-card rehearsal pending |
| P1 | Repeated sample authors receive different cropped faces | Use a stable author-to-image assignment in sample feed posts | Small | Proposed |
| P1 | Sample comment sheet controls are small and long text can overflow | Improve touch sizes, wrapping and short-screen scrolling | Small | Proposed; physical keyboard check pending |
| P1 | Completing a sample Truth returns to the same pending Activity request | Reflect completion in the sample list or explain a deliberate reset | Small | Proposed; observed in current audit |
| P1 | Many optional mechanics distract from the core proposition | Use a 7-minute friend-group narrative; keep secondary features for questions | Small | Documented in DEMO_STRATEGY.md |
| P2 | Several preview cards repeat the same question or begin at identical vote splits | Curate varied, connected examples; avoid arbitrary fake engagement | Medium | Content recommendation |
| P2 | Icon-only navigation and long-press discovery require explanation | Preserve the current visual direction; explain the five destinations and rehearse discovery | Small | Founder-led walkthrough recommendation |
| P3 | Live typing, presence, notification delivery and production scale | No change needed for this demonstration | None | Excluded |

## Acceptance

Use QA sign-in throughout. Check normal taps, sheet reopening, sample state reset, feature filters, main navigation, stories, profiles and chat reading at phone widths. Record observed outcomes separately from older QA reports. Sample interactions must not send messages, comments or votes to real friends. Do not claim every feature works from a screen opening alone.

No database changes, real-user messages, feature deletions, new services or public deployment are part of this pass. No temporary app fixes remain from this audit.

## Proposed order, if implementation is requested later

1. **Agree on the story and vocabulary.** Select the primary social loop, four-person cast, one source moment and one outcome. Review the proposed seven-minute script before touching screens.
2. **Resolve the demo blockers.** Address the small-phone card collision, sample comment continuity, visible disclosure and source-to-outcome continuity. Keep the existing visual direction.
3. **Make secondary destinations honest.** Clearly distinguish static concepts, unavailable memories and functioning group activity. Do not delete secondary features.
4. **Polish identity and navigation.** Keep names/portraits consistent, clarify action labels and give close/back controls comfortable, named targets.
5. **Rehearse on the meeting device.** Complete the route twice, including keyboard, scrolling, modal exits and recovery. Only then decide whether the build is ready for a guided demonstration.

Effort is relative, not an estimate in hours: Small means copy or one bounded interaction; Medium means several connected states and a mobile review. No work is scheduled or promised by these estimates.

## Reviewable acceptance criteria

| Proposed change | Acceptance before calling it done |
| --- | --- |
| Small-phone Play layout | Full primary statement and choices remain readable at 320×568 and the intended device size, with no overlap |
| Sample interaction state | Comment survives sheet reopening and navigation; reset is clear; another sample does not inherit it |
| Sample credibility | A new viewer can distinguish example content before acting and cannot mistake it for measured traction |
| Connected demo scenario | Source, actor, prompt and outcome match across the exact screens in the script |
| Activity completion | Finishing the sample does not leave an unexplained pending task |
| Terminology | Create, Play, Activity and feature explanations use agreed names |
| Circle feature status | Static concepts and unavailable features are explained without implying that the whole Circle is broken |
| Repeatability | Two rehearsals need no deletion of shared QA history or cleanup of real messages |

The next deliverable should be a reviewed shortlist, not an unsolicited redesign. Main-screen implementation remains paused until the founder requests it.
