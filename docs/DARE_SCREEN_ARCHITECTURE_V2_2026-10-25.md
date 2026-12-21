# DARE screen architecture v2 — preserve the personality, consolidate access

25 October 2026. Audience: close friend groups aged 16–28 globally.

This proposal incorporates the founder's explicit corrections: **Multi-like remains a signature feature; existing stickman designs remain the visual identity; Jail remains a substantial mechanic with a permanent Feed-header icon.** It supersedes earlier recommendations to defer Jail or reduce it to a cosmetic badge, and the generic stickman treatment in the first generated concepts. No app behavior or code was changed during this design review.

This is the proposed information architecture. Existing implementation, proposed changes and unfinished prototypes are distinguished below. Source inspection is not fresh production verification.

## 1. What must remain recognizably DARE

- Multi-like: repeated taps, floating multiplier badge, person-by-person tap counts, color progression, heart bursts, audio/haptics and the author's avatar-to-stickman celebration.
- Avatar-headed stickmen: large real circular photo heads, existing colored rings, slender rounded white-bar limbs, recognizable proportions, existing poses/accessories and movement.
- Named interactions: Prediction, Dare, Truth, Verdict, Deal, Promise and Rumour retain their identities and different rules.
- Jail: cases, voting, an occupied cell, visiting, interactive props, prisoner participation, release and shared case history.
- Before / During / After: existing event chapters remain.
- Context: a joke that starts in chat retains its original message when it becomes a Prediction, Deal or Jail case.

Aggregation means sharing entry points, familiar controls and connected activity. It does not mean making all these mechanics behave like a poll or renaming everything with generic labels.

## 2. Final proposed navigation

**Bottom navigation: Feed · Chats · Create (+) · Plans · Circle.**

This revises the previous mockups' Home / Chats / Create / Plans / Inbox arrangement. Feed is the familiar daily landing. Circle deserves a stable destination for the group's identity, people and archive. Activity returns to the header, where the existing app already exposes alerts.

| Root item | Exact screen title | Primary purpose |
| --- | --- | --- |
| Feed | Small `dare` wordmark; selected Circle below | See friends' stories, posts and playful activity |
| Chats | Chats | Circle conversation, direct messages and existing conversation tools |
| Create | Start something | Open a sheet; Share / Play / Plan are modes, not three new root tabs |
| Plans | Plans | Upcoming, live and past real occasions, including birthdays |
| Circle | The actual group name | Group identity, members, invitations, shared memories, rules and settings |

**Feed header, left to right: Jail icon · Play icon · dare · Activity icon · your avatar.**

- Jail uses the existing bars/stickman motif. It is always present and always opens Jail.
- Play uses the existing target visual language and opens the Play collection.
- Activity uses the existing alert-heart convention, with a clear accessible label. A heart notification here is distinct from the in-post Like control by placement and context.
- Your avatar opens your Profile.
- Chats is in the bottom bar, freeing its old header slot.
- No primary navigation depends on long press. Long press may remain a shortcut.
- Below the header: selected Circle name + chevron + private-audience indicator. Switching changes the group context deliberately; it never silently broadens an item's audience.

Jail badges indicate a real pending vote or occupied cell. The icon does not alternate with a trophy. An empty Jail is still accessible.

## 3. Feed: stories, moments and play

Feed order:

1. Stable header and Circle switcher.
2. The existing story-stickman rail, with real friends' heads, bodies, rings and names.
3. Small filters: **All / Moments / Play**. They filter the same Circle's content.
4. The actual feed. A regular post, an open Prediction, a completed Dare and an event moment can coexist with recognizable type labels.
5. A compact next-plan row when relevant. An occupied-Jail card can appear once when the case changes; it does not repeat every few posts.

The default view should not stack a giant collage, several dashboards, multiple carousels and a feature catalogue before the first friend contribution. Preserve the character rail's proportions and motion; manage its overall height rather than replacing it with ordinary avatar circles.

### Multi-like, preserved in full

The previous image's `You × 12` showed only part of the mechanic. The real design requires all of these layers:

| Layer | Exact placement / behavior |
| --- | --- |
| Repeated likes | Heart control and repeated double-taps on post media add likes using the current interaction model |
| Unique people | Below-media summary remains `4 friends liked this`, separate from repeated tap totals |
| Personal multiplier | Existing floating `heart / 24×` badge remains attached to media; tap opens Likes |
| Likes sheet | Person rows such as `Maya · 24 likes`, `Leo · 8 likes`, `You · 12 likes`; preserve the top-tapper identity without presenting a global leaderboard |
| Sensory response | Preserve heart bursts, evolving color, bubbling sound and haptics; honor sound/reduced-motion preferences |
| Milestone | Preserve the author-avatar transformation: grows a body, moves across the post, celebrates, returns to the author position |
| Notifications | Activity → Reactions summarizes a burst such as `Maya liked your post 24 times`; avoid 24 separate alerts |

Source defines color stages every 15 taps and dance milestones every 50, including groove/shuffle variants. The inspected persistence function currently caps per-person likes at 50, while client effects are written for later stages. This is an existing rule mismatch to resolve explicitly before promising unlimited progression. The navigation redesign itself does not change the limit or remove the choreography.

### Feed feature mapping

| Existing capability | Exact proposed home / label |
| --- | --- |
| Text/image/video/audio posts and image carousels | Create → Share → **Moment**; rendered in Feed |
| Caption, optional cover/template, media controls | Moment composer → media editing; preserve simple posting first |
| Normal stories | Your story → **Story** |
| Dedication stories | Story composer → **Dedication** → choose recipient |
| Close Friends stories | Story composer → Audience → **Close Friends**; explain that this is an audience choice, not another Circle |
| Text/music/filter/drawing/overlay tools | Story editor → editing toolbar |
| Story viewers/reactions | Your story → **Viewers & reactions** |
| Story reply | Story viewer → Reply → original author's conversation |
| Story dislikes | Existing reaction capability remains scoped to Story; recommend neutral `Dislikes` wording instead of `Hates`, and decide its future separately |
| Post comments/nested replies/comment likes | Post → **Comments** sheet |
| Share to chat | Post → Share → choose authorized conversation; original audience still governs opening it |
| Save | Post menu → **Save privately**; Profile → Saved |
| Friends Highlights | Post menu → **Add to Circle memories**; show that this is shared before saving |
| Edit/delete/hide/report | Post menu; each action needs working feedback and clear scope |
| Ask Truth / Give Dare / Prediction / Rumour about post | Post menu → **Start something from this** → named type; keep source attached |
| Activity created from a post | Post footer → **Started from this** → linked interactions |

Saving privately and contributing to shared memories must remain different actions. A member saving an item never grants new people permission to view it.

## 4. Play: a collection with distinct mechanics

**Entry:** Feed header target icon → **Play**. Secondary entry: Circle → Play; both open the same collection. Creating happens from the + sheet or contextually in chat/posts/plans.

Play uses **Open / Needs an update / Finished**. A filter button exposes type and `For me / Created by me / Everyone`. Avoid requiring users to visit seven unrelated feeds to catch up.

| Name users see | Meaning | Create path | Main detail screen |
| --- | --- | --- | --- |
| Prediction | A call about a future outcome | Create → Play → Prediction | Claim, subject, deadline, calls, source, replies, outcome |
| Dare | An action someone is invited to do | Create → Play → Dare | Recipient choice, effort/time, completion/proof, review, reactions |
| Truth | A question directed to a person | Create → Play → Truth | Answer or pass; answer audience; optional explicit Truth/Lie game |
| Verdict | A question with two choices | Create → Play → Verdict | Text or media, custom options, votes, comments and result |
| Deal | An agreement with a condition and consequences | Create → Play → Deal; or Prediction → Add a Deal | Terms, people, assent, result, consequence fulfillment |
| Promise | A personal commitment | Create → Play → Promise | Maker, commitment, date, support/responses, update |
| Rumour | An attributed claim friends discuss and evaluate | Create → Play → Rumour | Claim, source/context, subject, believe/cap, response, confirmed/false/unresolved outcome |

Prediction, Deal and Promise share date/participant/outcome controls but remain different types. A Deal can exist independently or attach to a Prediction. A Promise should not require inventing another person or a wager. Truth is an answer request, not a renamed Verdict.

**Custom Card** becomes the **Custom** option inside Verdict: choose text or media and write the two choices. This is the clearest true product merge because the user's job is the same. Do not label authored Truth questions as Verdicts; the current profile presentation contains that mismatch.

**The Start something sheet:**

- Share / Play / Plan modes.
- Play shows Prediction, Dare and Verdict first.
- A visible secondary row names Truth, Deal, Promise and Rumour. The actual words remain discoverable; there is no cryptic “Text Based Verdicts” category.
- Keep a contextual audience row and remember the user's last selected Circle, without silently inheriting an unrelated recipient.

**Shared detail layout:** Back → type/title → author/participants → source quote if any → visible audience → current state → one primary action → replies → outcome. The header, artwork and controls retain each type's identity. Different mechanics do not share inappropriate actions: voting on a Deal is not the same as agreeing to its consequences.

### Dares, Truths and challenges

| Existing capability | Placement |
| --- | --- |
| Received / Sent / Completed dares | Play → Dare filter → **My dares** → Received / Sent / Completed; Activity links into the exact item |
| Accept/refuse/chicken out | Dare detail → **Accept / Pass / Withdraw**, with clear state |
| Upload proof | Dare detail → **Add proof** |
| Challenger approval/rejection | Activity → Your turn → **Review proof** → same Dare detail |
| Audience Real/Fake votes | Shared Dare proof view, only within its approved audience |
| Approved Dare reel | Play → Finished → Dares; optional media-view toggle, not a root tab |
| Received/sent Truth questions | Play → Truth filter → **My truths** |
| Truth answer/refusal | Truth detail → **Answer / Pass** |
| Truth/Lie voting | Shared answer detail only when that game mode was chosen |
| Official/community challenge browsing | Play → **Challenges** → Browse; community mode released separately when ready |
| Circle challenge creation | Create → Play → Dare → **Circle challenge** |
| Join batch/minimum participants/proof window | Challenge detail → Join → **Challenge room** |
| Challenge proofs/votes/comments/chat | Challenge room → **Progress / Chat** |
| Active/completed/eliminated history | Challenges → **My challenges**; retain truthful status, avoid shaming copy |

The public challenge platform is not part of the initial private-circle promise. It has an exact future home rather than being mixed into ordinary friend activity.

## 5. Jail: permanent visibility and the full social loop

**Jail is a core signature feature in this revised direction.** Its room and consequences stay substantial. A persistent icon carries its discoverability without requiring a sixth bottom tab.

### Header behavior

| State | Icon treatment | Tap destination |
| --- | --- | --- |
| Nobody inside | Existing bars/stickman outline, neutral | Jail home with empty cell and Open a case |
| Vote needs attention | Same icon, small pending dot | Jail home focused on the open case |
| Occupied | Same bars, prisoner's actual avatar head / accent | Jail home focused on the occupied cell; Visit is primary |
| Recently released | Brief open-door/release cue, no endless flashing | Release scene once, then normal Jail home |

The top-level destination stays predictable. State changes affect its contents. Optional reduced-motion treatment is static.

### Exact Jail screens

1. **Jail home:** current case/cell, Rules, Past cases. Idle copy: `Nobody's doing time.` Main action: `Open a case`. Small links to Friendship Court and a separate Roast night invitation where enabled.
2. **Open a case:** choose a Circle member, short charge, optional message/photo receipt, visible sentence rule, `Open vote`. Chat long-press → `Send to Jail` preselects the message author and preserves the source quote.
3. **Case:** accusation, receipt, accused person's defence, Circle replies, electorate, progress and `Send / Forgive`. A six-member Circle displays a four-Send majority threshold. Viewing the source returns to the exact message or post.
4. **The cell:** actual avatar-headed prisoner behind bars, countdown, prisoner motion, visitors and shared props. `Visit` opens this screen directly from any Jail card.
5. **Release:** door opens, original stickman release pose, short reply, diary and `Save case to memories`.
6. **Past cases:** case archive scoped to that Circle. Each case opens the complete story and its original receipts.

### Preserve the fun inside the cell

- Leave note → small note composer → note appears on the wall, attributed to its sender.
- Rose → visible gift on the table and a visitor acknowledgement.
- Hug → brief shared character interaction.
- Paper ball → a playful throw with a cooldown.
- Tap bars → brief animation/response.
- Prisoner emotes/poses → pacing, sitting, reading, push-ups and other existing actions.
- Diary → case highlights and deliberately retained contributions.
- Proposed addition: **Message from the cell**, so the prisoner can answer in this room; **Make my appeal** is a clear contribution, not a paid escape.

The current sentence is one hour and makes normal Circle chat read-only. This plan preserves that as the current baseline; it does not silently change the sentence to a costume. For validation, compare that duration with a shorter sentence and observe whether the joke continues or the prisoner simply leaves. Show the chosen rule before participation. Game preferences, leaving/reporting and the prisoner's own room access must remain available. Do not charge for release.

The current source uses a 24-hour ballot window, the original Circle membership electorate including the target, strict majority for Send, one inmate, and one sentence per target per 24 hours. Keep these rules legible in `Jail → Rules` and preserve them unless explicitly revised. A live countdown must reflect the actual shared sentence, not local decoration.

Current notes/gifts/hugs are partly local embellishments; the proposed shared room requires both sides to see and retain appropriate actions. Court/Roast contain prototypes. Those are delivery tasks, not completed capabilities implied by this screen plan.

### Court and Roast

**Friendship Court:** Jail → Friendship Court → choose/open case → lobby → hearing → verdict. Roles, defence, witnesses, speaker states and judge/jury theatre remain. A verdict uses the same case/sentence as ordinary Jail voting, preventing two incompatible prisons. Prototype completion can follow a dependable core Jail without hiding Jail itself.

**Roast night:** Play → Group games → Roast night. Optional shortcut from Jail home. Lobby → join → prompt/round → submissions → vote → selected highlights. Existing Roast, Titles, Compliment ambush and Predictions become modes in that room. Participation is chosen, and a roast session does not automatically create a jail sentence.

## 6. Chats and the living friend identity

Chats contains the selected Circle conversation first, direct conversations below, and a clear `Who's around` stickman rail. Inbox requests move to Activity. Useful content dominates the list; Darren can be pinned by choice rather than outranking friends automatically.

| Feature | Exact proposed path |
| --- | --- |
| Circle messages, image media, quoted replies, swipe reply, retry | Chats → **[Circle name]** |
| Direct messages, typing/presence/seen, attachments, rich shares | Chats → **[person]** |
| Turn a message into an interaction | Message long-press or contextual action → **Start something**; the source remains attached |
| Jail from chat | Message menu → **Send to Jail** → Open a case |
| Game invitations/results | Conversation → + → **Play a game**; receipts stay in the conversation |
| This Or That / Callback / Agree Or Fight / Assumptions / Finish My Sentence | Play a game → exact game name; one shared invite/round/result pattern |
| Mood Block + Freeze | Conversation menu → **Take a pause** → duration and optional explanation; indefinite remains a clearly labelled duration choice |
| Temporary guests | Conversation menu → **Invite a friend** → participant/history disclosure → recipient acceptance; show current guest visibly |
| Clear chat | Conversation details → **Clear for me**, distinct from deleting a shared item |
| Mute/block/report | Conversation details → **Privacy & controls** |
| Daily Challenge | Chats → **Reconnect** → **Match Hour** → friend/question → conversation; retain clear optional timing |
| Can't Sleep | Chats → **Rooms** → **Can't sleep?**; optional quiet-room invitation in status; release after scope/expiry are reconciled |
| Darren | Chats → **Darren**; optional pin/mute; contextual `Suggest a prompt` in creation |

The source currently scopes some direct-chat requests to active Circle context. This plan does not imply permission to combine those histories across circles. The visible conversation context must match the deployed access model; a cross-circle DM redesign is a separate decision.

### The actual stickman system

Use the existing StickmanBody, CourtStickman, party and milestone family. The physical construction matters: photo head + colored ring + white-bar body and limbs. No generic smiley head should substitute for a friend's actual avatar where one exists.

| Location | Role of the existing character |
| --- | --- |
| Feed story rail | Recognizable people and story availability |
| Chats → Who's around | Activities and availability, with existing poses |
| Multi-like milestone | The post author's avatar becomes the celebratory character |
| Jail | Prisoner, visitors, moods, actions and release |
| Court | Accused, judge, witnesses, speaking and defeated states |
| Birthday party | Movement, dancing, cake, accessories, shared scene |
| Profile | Your persistent identity and customization preview |
| Outcomes | Small celebration by the actual participants |

Keep existing personal colors on rings/characters rather than forcing every character into mint. Use a quieter shell around them. Preserve pose and motion language; a pause/reduced-motion preference should simplify movement without changing identity.

**Status:** Your stickman → Set status: Around, Sleeping, Watching TV, Studying, Gaming, Working, Listening, Eating, At the gym, On the move, Out out, Chilling, Coffee run. Proposed additions: duration and Invisible. Status is what I am doing; presence is whether I am connected. Do not conflate them.

**Customization:** Profile → Your stickman → Customize. Accessories: Bare minimum, Main character shades, Tiny beanie, Crown energy, Chaos horns, Headphones on, Too innocent, Soft launch, Street mode, Star player. Animation choices: Low-key, Wave check, Bouncy, Little dance, Strut, Sleepy, Spin cycle, Hype, Floaty, Floor time. Preserve all existing options; labels can be tested without redesigning the characters.

## 7. Plans and birthdays

Plans has **Upcoming / Now / Past** and a + action. A compact plan may also be pinned in chat/feed. All entry points open the same event.

| Capability | Exact placement / label |
| --- | --- |
| Event creation | Plans → + → **Make a plan** |
| Time undecided | When → **Decide together**, a proposed extension |
| Cover/date/time/timezone/place/description/type | Plan form; cover and extra details optional |
| Review/privacy/invitees | **Review plan**, using the existing review capability |
| RSVP / attendance | Plan header → **Going / Maybe / Can't**, with visible response list |
| Readiness / on-the-way | Before → **I'm ready / On my way** |
| Media/voice contributions | Current chapter → **Add a moment** |
| Prediction/Dare/Truth/Deal/Promise/Rumour within event | Chapter → **Start something**; same original type, attached to this plan |
| Confirm/postpone/reschedule/cancel | Organizer menu → **Manage plan** |
| Organizer transfer/recovery | Manage plan → **Organizer** |
| Schedule history | Plan details → **Changes** |
| Wrap-up and unresolved actions | After → **Wrap up** / **Needs an update** |
| Curated recap | After → **Recap**; optionally save to Circle memories |

Birthday is a **plan type** with extra celebration surfaces:

- **Birthday board:** Wishes / Memories / Play.
- Add something: wish, old photo, video/voice, compliment, inside joke or birthday dare.
- Birthday dare uses the normal Dare lifecycle.
- Optional anonymous note is explicitly enabled, with subject/host controls; it is not the default experience.
- **Join party:** existing spatial stickman party room, dance, movement, cake, balloons, confetti, accessories and snapshots.
- **After:** birthday recap / wishes capsule with the original audience and contributors' controls preserved.

The current inspected birthday entry opens the logged-in user's room. Joining another friend's celebration needs a completed invitation path. The architecture assigns it a home without claiming that missing path is already delivered.

## 8. Circle, memories, profiles and settings

Circle is the group's home base, not another competing feed. Show group name, existing character cast, brief shared identity, Invite, Members, next plan and a compact weekly recap. Destinations: **Memories / Play / Members / Circle settings**.

| Feature | Exact proposed home |
| --- | --- |
| Create/join/switch Circles | Circle selector → **Your circles** → Create / Join |
| Invite link, invite preview/acceptance | Circle → **Invite friends**; entry link → **Join [Circle]** |
| Member list/search, permissions/remove/leave/ownership | Circle → **Members** and Circle settings |
| Week Highlights | Circle → Memories → **This week** featured recap |
| Friends Highlights | Memories → **Saved moments** filter |
| Event/birthday recaps | Memories → **Plans** filter |
| Finished Prediction/Deal/Promise/Dare/Truth/Verdict/Rumour | Memories → **Play** filter, when deliberately saved |
| Jail case keepsakes | Jail → Past cases; selected case → **Save to Circle memories** |
| Personal saves | Profile → **Saved**, private by default |
| Profile avatar/name/bio | Header avatar → **Profile** → Edit profile |
| Personal posts | Profile → **Posts** |
| Personal interaction history | Profile → **Play**, with original type filters |
| Lore | Profile → **Lore**, a curated selection of permitted shared memories, not a new database of all private content |
| Aura/current/lifetime/history | Profile → **Aura** → Activity; quiet summary, no extra root tab |
| Friends/search/requests/Close Friends | Profile → **Friends**; requests appear in Activity |
| Other-user profile | Tap a person → Profile; show only content audience permits |
| Social DNA / Relationships | Profile → **Relationships**, with Social DNA as its optional subtitle |
| Alliance / Favorite / Rival / Conflict | Relationships → original mode; proposed mutual/private controls, especially for conflict and public labels |
| Appearance and mobile preferences | Profile → Settings → **Appearance** |
| Sound/haptics/motion | Settings → **Sound & motion** |
| Notification preferences | Settings → **Notifications**; Circle settings → Quiet hours / Mute Circle |
| Audience/block/report/account access | Settings → **Privacy & audience / Blocked accounts / Account** |
| Export/delete/logout and credentials | Settings → **Account**, where supported or to be completed |
| Rules/support/tutorial | Settings → **Help & rules**; existing Dare Center becomes an explicit guide |

**Friends** means personal connections. **Circle** means a named shared group. **Close Friends** means a saved restricted story audience. Explain these distinctions where audience is selected; do not use Friends/Group/Crew/Circle interchangeably. Named recipients outside the selected Circle should not be accidentally selected for Circle-only interactions.

Current Week/Friends highlights are local; shared archive behavior requires durable cross-device state and appropriate deletion/access rules. Recap selections also need persistence. Removing or expiring an original must not be circumvented through an old saved copy.

## 9. Activity and less-visible features

**Activity** opens from the feed header and uses **Your turn / Reactions / Circle updates**.

| Feature | Exact placement |
| --- | --- |
| Friend/Circle/guest invitations | Your turn → request card → accept/decline |
| Dare/Truth decisions, proof review | Your turn → exact interaction |
| Deal/Promise confirmation | Your turn → **Review agreement** |
| Jail vote/defence/appeal request | Your turn → exact Jail case; header Jail badge refers to this same state |
| Event RSVP/organizer confirmation | Your turn → plan |
| Due predictions and other outcomes | Your turn → **Add the outcome** |
| Multi-like/story/comment reactions | Reactions, bundled by person/content |
| Replies/mentions | Circle updates or direct conversation, preserving source |
| Plan changes/cancellation/completion | Circle updates → plan |
| Jail verdict/release, completed plays | Circle updates → result |
| Older history | Activity → older entries/pagination |
| Profile/photo-view/repeated-attention “signals” | Optional future **Signals** subsection only after actual behavior and visibility preferences are defined; never infer someone's intent from viewing |

The existing guide overstates some Signals behavior and current suspicious-alert rendering is hidden. This is not a reason to invent working surveillance features in the design.

Other room/template capabilities have a precise home:

- **Prank a friend:** Play → Group games → Prank a friend → normal Dare composer with a harmless prank template.
- **Impersonation:** Play → Group games → **Guess who**; invited participants know they are in a guessing game. Preserve invite, round, guess and reveal. No deceptive ordinary message impersonation.
- **Roast room modes:** Group games → Roast night, as described above.
- **Match Hour:** Chats → Reconnect; distinct from multi-day Challenges.
- **Can't Sleep:** Chats → Rooms → Can't sleep?; current room timing/test override must be reconciled before release.
- **Darren prompt assistance:** optional action inside Play/creation as well as his conversation.
- **Guest/demo mode:** explicit **Preview DARE**, separate from actual friend activity. No fake chat, proofs or memories inside an authenticated Circle's real content.

## 10. Why these aggregations are worth making

| Aggregation | User benefit | What stays distinct |
| --- | --- | --- |
| Several creation screens behind one Start something sheet | One known place to begin, including contextual creation | Feature names, inputs and consent |
| All playful activity in Play and Feed filters | Catch up without visiting seven feeds | Different card designs, votes, agreements and outcomes |
| Text/media/custom polls under Verdict | One familiar decision-making task | Media/text treatment and custom answer labels |
| Events and birthdays under Plans | One invitation, RSVP and occasion history | Birthday board and spatial party experience |
| Week/Friends/Event highlights under Memories | One place to revisit the group's history | Filters and original audience |
| Notifications in Activity | One place for pending actions and updates | Separate Your turn/Reactions/Circle updates |
| Mood Block/Freeze under Take a pause | One understandable boundary control | Temporary versus indefinite duration |
| Court and Jail share a case | Rich theatre leads to one real outcome | A quick vote and a full hearing remain different experiences |
| Same interaction reached from feed/chat/plan | The group sees one coherent story | Original context and permissions |

The result should feel **easy to enter and rich to explore**. Consolidation succeeds when a person can name the place to start and the place to find the result, while the interactions themselves still feel unmistakably DARE.

## 11. Delivery order and corrections to the first images

**First:** reliable invitation/join, actual character system, Multi-like fidelity, permanent Jail header, core shared Jail case/room, Feed/Chat/Create, truthful audience controls, working report/hide/member actions.

**Next:** shared Play details and outcomes, actionable Activity, Plans with existing chapters, durable Memories.

**Then:** finish the prototype Court/Roast/party extras and selectively enable advanced rooms/Signals. These are implementation readiness stages, not removal of Jail or the named core interaction types.

The earlier nine images remain useful for layout discussion but are not approved visual specifications. Correct them as follows:

1. Home → Feed; restore dedicated Jail and Play header entries, move Activity to header, restore Circle in bottom navigation.
2. Replace anonymous doodle avatars with actual photo-headed stickman geometry and existing ring/limb treatment throughout.
3. Restore the media-overlay Multi-like badge, person-by-person Likes sheet, color states and author-avatar milestone sequence. A static image should show an actual state, with additional frames for motion.
4. Add full-size Jail home, case vote, occupied cell and release concepts using the existing assets.
5. Keep Deal/Promise/Truth/Rumour names visible in creation and original semantics in detail screens.
6. Revise the generated Inbox concept into Activity reached from the header.
7. Add Circle overview and identity customization concepts; current saved mockups underrepresent these.

Evidence anchors: [Feed screen](../src/components/screens/FeedScreen.tsx) (LikeMilestoneStickman around938; header around7136), [Like badge](../src/components/ui/LikeTapBadge.tsx), [Like effects](../src/utils/feedLikeEffects.ts), [StickmanBody](../src/components/circles/StickmanBody.tsx), [CourtStickman](../src/components/court/CourtStickman.tsx), [Jail screen](../src/components/screens/CircleJailScreen.tsx), [Jail votes](../src/components/circles/CircleJailVotesScreen.tsx), [Event rooms](../src/components/screens/DareEventsScreen.tsx), [Profile presentation](../src/components/profile/SocialProfileView.tsx), [Status choices](../src/services/stickmanStatusService.ts), [Customization](../src/services/stickmanCustomizationService.ts).
