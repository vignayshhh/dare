# DARE: feature inspection and product direction

**Follow-up revision:** The founder has confirmed that Jail must remain a substantial visible feature and that the original Multi-like and stickman designs must be preserved. The [revised screen architecture](DARE_SCREEN_ARCHITECTURE_V2_2026-10-25.md) supersedes this report's Jail-defer/cosmetic-only recommendation and gives the updated full feature placement and names.

Prepared 25 October 2026. Intended audience: close friend groups aged **16–28 globally**, incorporating the founder's clarification during this review.

**DARE's strongest opportunity is a private place where group banter becomes something friends do together and remember.** The existing predictions, deals, dares, events, expressive reactions and memories can support that promise. The immediate priority is making their connection obvious and dependable.

Suggested positioning: **“Your group chat, with a plot.”** Supporting description: **“Make plans, call what happens next, and keep the moments with your people.”** Treat this as a positioning hypothesis to test with groups, not a proven tagline or a guarantee of success.

This is a product and UX assessment, not an implementation change or a fresh functional QA certification. I inspected the current working-tree source across the feature families, related services and state, existing QA documentation, and nine saved desktop/mobile screenshots. I also checked primary external sources for competitive and audience context. No authenticated live session, user research, retention dataset, production deployment or new end-to-end test was used. Source presence does not establish deployment or actual user adoption. Several documents are older than the current implementation; source findings below take precedence where they disagree.

## 1. The product to build

DARE should give a group of roughly four to eight friends a reason to create a little shared story: someone says something, others join in, something happens, and the outcome becomes part of the group's history. Four to eight is an initial research cohort shape, not a membership restriction. Two people should still be able to enjoy the app.

The everyday foundation remains simple: a photo, message, voice note, reaction or availability signal. A user should not have to invent a dare or perform for friends to participate. The distinctive interactions become optional ways to make an ordinary exchange more memorable.

An example of the full experience:

1. A friend posts, “Friday noodles?” in Circle chat.
2. Someone turns it into a plan with one tap and proposes a time.
3. Another predicts, “Leo will arrive before the food.” Friends make their calls.
4. Leo optionally accepts a playful deal: if late, he chooses the next film; no money or uncomfortable consequence is needed.
5. Friends share a few ordinary moments before and during the hangout.
6. Someone settles the prediction. The app brings the result back to the conversation.
7. The group saves a photo and the prediction's outcome in its shared history.
8. Next week, that memory gives somebody a natural reason to make another plan.

Every part of that arc is more valuable because it involves these particular people. A large stranger feed, an elaborate points economy or a new standalone room is not required for this hypothesis.

For friends living apart, the same structure must work with a film night, a game, a call, a shared project or a trivial prediction. In-person events cannot be the only way to obtain value.

**The first market should be a recognizable friendship situation.** Age 16–28 is the addressable audience, but it is too broad to be one launch persona. Research these groups separately:

| Segment | Initial situation to investigate | Design implication |
| --- | --- | --- |
| 16–17 | Existing school/local friend groups | Private defaults, age-appropriate prompts, strong control over personal claims and proof sharing |
| 18–22 | University friends, housemates, friends who game or go out together | Frequent casual interaction, lightweight plans, inside jokes, group participation |
| 23–28 | Friends balancing work or living apart | Asynchronous participation, practical scheduling, occasional reunions and persistent memories |

My proposed first acquisition cohort is intact 18–22 friend groups because the plan/play/memory hypothesis can be observed frequently. This does not narrow the intended 16–28 product. Teen testing should follow a deliberate age-appropriate experience; the current onboarding explicitly requires 18+ and cannot simply be described as suitable for 16+.

## 2. What the competitive evidence changes

“Private,” “authentic” and “close friends” are useful attributes, but weak differentiation by themselves. Instagram introduced Instants in May 2026 for unedited photos shared with Close Friends or mutual followers, with access through Instagram and a standalone app in selected countries. [Meta's Instants announcement](https://about.fb.com/news/2026/05/instants-share-in-the-moment/).

Event invitations and albums also have established alternatives. Partiful describes shareable invitations, RSVPs, reminders and collaborative event photos. DARE's opportunity needs to go beyond implementing those utilities: its distinctive hypothesis is that ongoing group conversations and playful commitments make each occasion part of a continuing shared story. [Partiful's product description](https://help.partiful.com/en-us/articles/15525594-why-use-partiful).

Friendship value and attention fatigue can coexist. Pew's 2025 report found 74% of surveyed US teens said social media made them feel more connected to friends, while 45% said they spent too much time on it. This was a US 13–17 survey, not evidence about the entire global 16–28 audience, and it does not establish causality. It supports investigating satisfying connection without assuming more time spent is always better. [Pew report](https://www.pewresearch.org/internet/2025/04/22/teens-social-media-and-mental-health/).

These sources do not prove demand for DARE. The competitive conclusion is an inference: **the strongest differentiation to test is a connected experience of playful participation, real outcomes and shared memory.** Multi-likes or predictions alone are easy for other products to copy. The accumulated history and habit of a particular group are harder to recreate, provided the group actually enjoys using the product.

## 3. Feature-by-feature decisions

“Keep” means preserve the user value. It does not mean the current implementation is ready to launch. “Defer” means remove from the initial product promise and navigation while retaining the option to revisit it.

| Feature | What exists in the inspected source | Decision and intended experience |
| --- | --- | --- |
| Circles | Multiple memberships, active-circle switching, up to three owned circles and unlimited joined circles, invitation acceptance and management capabilities | **Core.** Start onboarding with one group. Show its name and people wherever content is created. Preserve overlapping friendship groups. |
| Circle home | Members, event previews, highlights, inspiration sections and a large image collage; some sample content mixed into normal surfaces | **Rebuild hierarchy.** Lead with actual friends, one timely action, next plan and recent moments. Put examples in an explicitly separate demo. |
| Circle chat | Text, image messages, replies, swipe reply, retries and contextual conversion into Dare/Truth/Prediction/Deal/Promise/Jail | **Core differentiator.** Add a visible “Make it a thing” action alongside the long-press shortcut. Retain the source quote and return to chat after creation. |
| Direct messages | Persistent conversations, presence/typing, replies, games and temporary participant invitations | **Core utility.** Explain participant changes and history access. Prioritize dependable human conversation and clear circle context. |
| Feed posts / quick moments | Text, image carousel, video and audio; mandatory caption; editing/template paths | **Keep, simplify.** Allow captionless media and quick capture. A normal moment should require almost no creative effort. |
| Multi-likes | Repeated taps per person, distinct count of people, tap totals in the likes sheet and top-tapper badge; persisted maximum 50 per person per post | **Signature expression.** Teach “Tap again to hype them up.” Keep people count distinct from hearts. Use a few tactile milestones, batch notifications, allow adjustment. Avoid framing a top tapper as a better friend. |
| Predictions | Named subject, deadline, will/won't votes, subject's own expectation/comment, eventual creator/subject outcome resolution | **Lead play feature.** Favor familiar group situations. Add a visible settlement task, optional evidence and inconclusive/cancelled outcomes. Return the result to participants. |
| Deals | Condition, two consequences, date and participant choices; confirmation support; pending/declined agreements prevent resolution | **Keep under Play/commitments.** Explicitly agree to consequences. Separate the outcome from fulfilling the consequence. Use playful nonfinancial templates for launch. |
| Promises | Self/friend/group commitment, due date, keep/break voting, confirmations and outcome resolution | **Keep as a commitment template.** Default response should encourage the maker. Make renegotiation and cancellation possible; use skeptical voting only where participants want that tone. |
| Rumours | Attributed claim, optional subject, source/context, heat, believe/cap votes, comments and confirmed/false resolution | **Restrict and test later.** Preserve harmless suspense or inside jokes. A named subject should approve personal claims before circulation and have an easy stop/remove path. Avoid anonymous accusation mechanics. |
| Photo/video Verdict | Media plus question and two choices, voting, results, replies and undo; separate reel/destination | **Merge presentation with polls.** Useful for “Which outfit?” or a quick decision. Keep Verdict as an optional playful label; no dedicated primary tab. |
| Custom text card | Arbitrary prompt and two options; no normal deadline/outcome lifecycle | **Merge into Ask the group.** Text or media in one composer; optional close time, clear final result and archive. |
| Truth | Direct question, answer/refuse, approved answer and audience Truth/Lie votes | **Keep as voluntary Q&A.** Private answer first; recipient decides what to share. “Pass” should be easy. Make honesty voting an explicitly chosen game mode. |
| Direct dares | Recipient acceptance/refusal, proof, private challenger review, then audience Real/Fake voting | **Core but lighter.** Clear effort and audience before acceptance. Offer low-stakes “Done” completion where proof adds little. Participant control is essential before wider proof sharing. |
| Stories | 24-hour normal/dedication stories, friends/close-friends audiences, editor and messaging replies | **Keep simple.** Dedications fit the friendship promise. Focus on fast posting and replies; avoid expanding the editor into a large product. |
| Story negative reactions | Dislike control; owner audience sheet calls dislikes “Hates” | **Remove this framing.** Use expressive reactions without a hostility scoreboard around a friend's ordinary moment. |
| Events / plans | Create/review, cover, time/timezone, place, description, circle invitations, RSVP, readiness, organizer management and schedule history | **Core utility.** Quick plans should need very little setup. Make RSVP visible; provide a time-undecided route. Preserve richer controls for complex events. |
| Event Before/During/After | Contextual activities, photos/video/voice, completed outcomes and unresolved interactions | **High priority existing strength.** Show the current next action. Make every activity open and complete in place. Keep past/future chapters accessible without making users navigate them to contribute. |
| Event recap / wrap-up | Media/result recap; local preview selection of highlights; unresolved counts | **Finish and simplify.** Persist curated choices, let people add afterward and make outcome settlement easy. A recap should not depend on a host doing extensive administration. |
| Week/Friends Highlights | Existing highlights stored locally in the browser; event memories have backend support | **Upgrade into shared memory.** One durable group archive across devices, with edit/remove rights and consent for saving originally temporary content. |
| Birthday room | Wishes, memories, compliments, media/voice, dares, confessions, reactions and archived states; inspected entry starts with current user's room | **Keep as a birthday event template.** Complete friend invitation → contribution → reveal → scrapbook. Default to wishes and memories. Defer anonymous confession. |
| Birthday party room | Animated stickmen, dancing, accessories, cake, confetti and snapshots, with preview fallback | **Later delight.** A small shared celebration animation can precede an entire virtual room. Posting a wish should remain immediate. |
| Circle Jail | Majority ballot with source/reason, time window, durable sentence and one-hour restriction making the selected member's circle chat read-only | **Redesign before launch.** Cosmetic, opt-in, reversible joke with a visible end/appeal. Preserve access to conversation. No payment or reputation loss to escape. |
| Jail room embellishments | Animated prisoner, notes, roses, paper balls, hugs, emotes, timer and diary; embellishment state is partly local | **Reduce initially.** A small chat scene can deliver the joke. Do not imply local embellishments are shared. |
| Roast Jail | Client-side prototype with mock participants, scripted rounds, voting and highlights | **Defer full room.** If demand exists, test an asynchronous, opt-in compliment/funny-title round first. |
| Friendship Court | Client-side visual prototype with roles, phases, local tally and jail handoff | **Defer.** A brief optional defence reply inside a jail ballot captures much of the value with less ceremony. |
| Relationships board | Conflict, Alliance, Favorite of month and Rival; conflict acceptance/counter/resolution | **Remove public conflict/favorite ranking from launch.** Private appreciation and mutually accepted silly duo titles are better fits. |
| Conversation games | This Or That, Callback, Agree Or Fight, Assumptions, Finish My Sentence; invitations, persistent sessions and shared reveal | **Consolidate into Play.** Launch one fast choice game and one shared-memory game. Async first, optional live session, finite ending and result in chat. |
| Stickman statuses | Thirteen manually chosen activities; status rail and recent updates; no expiry found in inspected service | **Keep, improve utility.** Add expiry, invisible state and audience choice. Make “Free now” or “Want company?” actionable. Distinguish chosen status from online presence. |
| Stickman customization | Accessories and animations saved to profile, currently direct selection | **Keep.** Strong candidate for gentle rewards and later optional cosmetics. Let group experiences unlock commemorative items. |
| Daily Challenge / Match Hour | 8 PM local unlock, selects a known friend, prompts sending a question into their DM | **Move to optional Reconnect suggestion.** Let the person choose timing, friend and question. Avoid a mandatory daily appointment. |
| Can't Sleep room | Intended 2–4 AM room with reasons/chat/exit thanks; current service test override makes full-day room; scope/expiry promises need reconciliation | **Defer room.** Convert the useful need into an opt-in “Need company” status or temporary private circle hangout. Avoid late-night attendance incentives. |
| Community challenges | Official/custom habits, batches, minimum members, proof windows, votes, room chat and elimination/completion | **Defer public platform.** First test a flexible circle challenge using the same play and outcome components. |
| Aura | Starts at 100, current/lifetime balances, declared reward events and celebration surfaces; constants don't prove all earn paths are active | **Simplify to small cosmetic progress.** Reward shared experiences sparingly; cap farmable actions. Avoid social-worth rankings, daily loss or rewarding repeat tapping. |
| Darren | Prominent persona chat; active replies are local templates with limited context and local history, despite broader aspirational prompt text | **Optional host.** Explain rules, offer templates, narrate a real outcome when requested. Do not imply surveillance or knowledge of friends' intentions. |
| Alerts / invitations | Social alerts, interaction lifecycle updates and a separate invitation surface | **Unify the action layer.** One Inbox with Your turn and Updates. Show response/RSVP/settle actions directly, with bundled reactions and per-circle quiet controls. |
| Profiles/search | Identity, avatar/bio, discovery and other-user profile paths; current onboarding includes several configuration steps | **Supporting utility.** Prioritize recognizing friends and joining the right group. Delay nonessential customization until after the first social response. |
| Guest/demo/preview content | Guest entry plus several demo, mock and fallback surfaces | **Separate from genuine group activity.** A clearly labelled walkthrough can teach the product. Normal private chat and memories must represent real contributions. |
| Appearance/mobile navigation | Appearance settings, PWA/mobile shell and multiple screen layers | **Polish the basics.** Predictable back, keyboard handling, readable text, usable targets, reduced motion and visible tab labels matter more than another cinematic transition. |

## 4. The UI changes with the greatest leverage

The source currently maps bottom navigation to Feed, Dares, Create, Verdicts and Circle. The buttons render icons without visible text labels. The initial ordinary photo feed is a separate screen, and a long press on Create exposes Home. Chat is reached elsewhere. This makes the app's main activity difficult to infer: a close-friend product should make the friend group and its conversations immediately legible.

Proposed persistent navigation: **Home · Chats · + · Plans · Inbox**. Profile is reached through the user's avatar. The selected circle is visible in the header and composer. Memories live within Home as a clear destination, so they do not need another global tab. The + button is an action, not an empty destination.

Home should have a compact group identity row, up to two or three relevant “Your turn” items, the next plan when one exists, and real friend moments. An occasional shared memory belongs lower down. Avoid an empty module for every feature; omit modules that are irrelevant to that circle today.

The current action picker has “Text Based Verdicts” containing six different concepts, alongside a separate “Create Verdict.” Replace that root with **Share / Play / Plan**. Play can initially expose **Dare / Predict / Ask / Vote**. Deals and promises remain available as commitment templates; rumours appear only where group and subject preferences permit. Names can retain character while the entry route stays clear.

Use one interaction detail structure across the playful types: source/context, people, audience, state, deadline if applicable, one next action, responses and final outcome. Individual art and motion can differ. People should not need to relearn voting, consent and resolution on each type.

Several current date-bound cards move into “Happened already” when the deadline passes even if nobody has confirmed the outcome. Use **Open / Needs an update / Finished**. A missed deadline is not evidence that something happened. Spectator result views also contain a ten-second local reveal countdown; use a short, skippable visual reveal instead. Anticipation should come from an actual friend's update.

**Keep the stickmen as the recognizable visual signature.** Use them for presence, small celebrations and optional play. In the saved mobile screenshots, the warm dark surfaces, strong type and mint/peach accents have a coherent direction. The event form also gives a large amount of first-screen space to its title and cover before the fields. Reduce that ceremony for routine creation. Rich artwork can remain on an event invitation or recap where it has a purpose.

Practical visual defaults to test: readable 16px body copy, approximately 44–48px primary touch targets, captions with sufficient contrast, visible labels for primary navigation, restrained motion during daily tasks, and clear loading/sent/retry states. Respect reduced motion. Use real group images once available; offer a simple illustrated empty state beforehand. These are interface proposals, not claims from a new accessibility measurement.

## 5. Screens to add, extend or merge

| Surface | Existing foundation | Proposed work and acceptance condition |
| --- | --- | --- |
| Group invitation welcome | Circle creation, invitation capture/acceptance and management code already exist | **Finish and expose.** A creator can invite from creation success and the members sheet; a recipient sees inviter, circle and preview, joins, then returns to the intended activity. |
| First shared interaction | Many creation forms exist | **Add guided start.** Offer three context-appropriate examples. Let the inviter create one; new members can respond immediately. Do not force five onboarding tasks first. |
| Circle home | Current Circle screen | **Restructure.** A newcomer can identify their group and the single next useful action without scrolling through sample content. |
| Quick create / contextual play sheet | Action picker and chat interaction creator | **Merge entry points.** A chat quote carries into a short composer; selected audience stays visible; completing creation returns to the conversation. |
| One interaction detail | Multiple existing cards, detail and receipt components | **Standardize.** Voting, acceptance, proof and outcome follow the same understandable lifecycle across types. |
| Your turn Inbox | Alerts, invitations, received/sent dares and confirmation components | **Consolidate.** A person can find and complete all pending social actions without learning their storage category. |
| Outcome update sheet | Existing resolution functions | **Improve.** Responsible person can settle, cancel, mark inconclusive or flag disagreement, optionally add a photo, and notify participants once. |
| Quick plan | Existing event creation and structured review | **Simplify.** Name plus proposed time is sufficient; “decide time together” is supported. Detailed cover/type/description remain optional. |
| Event chapter/detail | Before/During/After already exists | **Complete action paths.** Every contextual card can be opened; RSVP is directly visible; organizer changes use an in-app sheet. |
| Shared memories | Existing highlights and event recaps | **Upgrade.** Saved content is durable and shared, selection persists, members control their contributions, event and playful outcomes are filterable together. |
| Group preferences | Existing membership/settings capabilities | **Expose and extend.** Invitations, membership, game preferences, quiet hours, personal boundaries, leave/block/report and history access are understandable. |
| Return after absence | No unified re-entry experience established by this audit | **Add only after the loop works.** A concise “Since you were here” view gives the next plan and a few real outcomes, without guilt over inactivity. |

Do not add a duplicate event-review screen: the current source already includes date/timezone, audience, place, description and edit links. Do not describe Memories or Inbox as completely absent; there are substantial existing pieces that need connecting.

## 6. Retention should come from four complementary loops

**Daily connection:** a friend shares an ordinary moment or availability → someone replies or gives expressive hearts → the friend feels acknowledged. Most sessions can end here. Measure reciprocal responses and voluntary return, not the number of hearts someone can produce.

**Anticipation and payoff:** a prediction/dare/deal creates a shared question → friends participate → real outcome arrives → participants see a satisfying conclusion. The key new investment is resolution, including an obvious owner and a graceful way to say “we don't know” or “plans changed.”

**Occasion:** a plan or birthday brings the group in → useful coordination → moments during it → shared recap afterward. Avoid requiring every attendee to complete several tasks. The app should help the occasion proceed with less coordination effort.

**Accumulated history:** funny completed interactions, photographs and shared events become a group archive → members revisit something meaningful → it starts another exchange. This depends on genuine durable group content, permissions and retrieval; browser-only highlights cannot carry the whole promise.

Use meaningful notifications: acceptance, a direct reply, a changed plan, an outcome someone participated in, and an optional recap. Aggregate repeat hearts. Offer user-chosen digests, per-circle mute and quiet hours. A finite catch-up state is appropriate: once the relevant activity is read, the app can say so.

A good small reward might be a stickman souvenir from a trip, a shared title the group approves, or a subtle celebration when everyone has contributed. Avoid making friends' approval a permanent worth score. Returning after a week should not destroy progress. Core conversation should remain available even if a person declines every game.

## 7. Concrete product blockers found in source

These are source findings requiring runtime confirmation before a release decision, not newly reproduced production incidents.

1. **Inviting the group is not reliably surfaced.** Current Circle home “Add members” has no click handler. A fuller member/invite screen exists, but the audit did not find its normal call site. Connect the existing capability before growth experiments.
2. **Some trust controls are placeholders.** Feed Save, Hide, Report and Unfriend currently dismiss the menu. In particular, reporting must perform the action it promises, especially around rumours and coercive play.
3. **Sample activity can resemble friends' actual contributions.** Circle home appends mock highlights and a showcase event; Circle chat preview fixtures are enabled unless a flag is explicitly false; challenge rooms combine synthetic and remote proofs. Separate demos, remove fixtures from ordinary experience and retain honest empty states.
4. **Outcome navigation is incomplete in parts of Events.** Activity summaries are not consistently clickable, and an optional activity-opening callback is not supplied in the inspected After caller. A result summary must lead to the original actionable interaction.
5. **The age promise is inconsistent with the new target.** Profile setup says 18+ and initializes that value true when absent. A 16–28 strategy needs deliberate age eligibility, age-appropriate defaults and content rules; changing a label is insufficient.
6. **Some social features are prototypes.** Court and Roast rooms explicitly use client-side/mock implementations. Darren's active brain is local template logic. Present capabilities honestly.
7. **Audience language is fragmented.** Friends, close friends, group, crew, topics, community and circle appear across surfaces, while current source also enforces active-circle boundaries. Audit actual deployment, then make visible audience copy match it exactly.
8. **Shared memory is only partly shared.** Week/Friends Highlights are locally stored and wrap-up selections are a local preview. Finish durability and shared permissions before positioning the archive as a central benefit.

The 16–17 cohort makes participant agency particularly important: named-person rumours need permission; a dare recipient should approve wider proof visibility; temporary chat guests need clear history boundaries; teasing should have an immediate stop; private defaults and working block/report controls must be part of the core experience. These are product requirements, not a jurisdiction-by-jurisdiction legal review.

## 8. A staged path to launch

**Stage one: make a real group succeed.** Finish invite/join, clear audience, quick moments/chat, functional participant controls and honest empty states. Remove demo activity from normal use. Define the age experience. Instrument the journey from invitation to first reciprocated interaction.

**Stage two: prove the distinctive loop.** Prioritize predictions, lightweight dares, ordinary moments with multi-likes and one optional commitment template. Unify the creator/participant/result flow. Complete the Inbox and outcome update. A user should understand how to start, respond and finish without instruction.

**Stage three: connect plans to memory.** Improve quick plans/RSVP, link event activities to detail, persist recap selection and shared highlights, and integrate birthdays as a template. Add time-undecided planning and calendar handoff when the basic plan flow is dependable.

**Stage four: tune delight using evidence.** Test cosmetic Jail, richer stickman rewards, a second game and optional reconnect suggestions. Restore deferred features only when a clear group need and repeated use justify their maintenance.

The smallest coherent first release is: **private Circles + chat/quick moments + multi-likes + predictions/light dares + quick plans + outcome updates + shared memories**, supported by identity, invitations, notifications and working boundaries. Polls and commitments fit as templates. Keep public community challenges, full Court, multi-round Roast, dedicated night rooms and elaborate virtual parties out of the initial promise.

Avoid adding a token economy, public friend rankings, a general recommendation feed or AI content production to solve cold start. The initial problem is assembling a real group and giving it an enjoyable reason to act together.

## 9. How to decide whether it is working

Start with approximately **30 intact groups**, with separately analyzed adult age cohorts and appropriately prepared teen research. This is a practical exploratory sample, not enough to establish global product-market fit. Follow them for four to six weeks, including time after facilitated onboarding ends. Observe quieter members as well as organizers.

Test three propositions separately: playful everyday chat; plans with playful predictions; shared memory. Learn what causes people to invite their own group, then whether that initial reason produces a second and third voluntary session. Run some comparisons sequentially if the sample is too small for interpretable randomized results.

Use a proposed north-star measure of **weekly reciprocating circles**. An initial operational definition: at least three distinct people contribute during the week, reciprocal actions occur across at least two days, and at least one shared interaction reaches an outcome or one plan/moment receives a substantive response. Exclude bots, demo content and repeat heart taps from distinct participation. Keep one-to-one usage in a separate measure rather than treating it as failed group use.

| Question | Measurement |
| --- | --- |
| Can a group assemble? | Invitation delivered/opened → accepted → first human response; report dropout at each stage |
| Is there an initial payoff? | Time to first reciprocal interaction; fraction of created circles reaching it |
| Do people return? | Week-one and week-four retained-circle cohorts, with denominators shown for both all created and activated circles |
| Does it depend on one organizer? | Share of contributions and initiations by the most active person; number of independent initiators |
| Do signature interactions pay off? | Started → accepted/participated → due → resolved; unresolved backlog and time to outcome |
| Do plans create value? | Plan response, reported occurrence, contribution afterward and next-plan creation; no need for location surveillance |
| Is memory useful? | Deliberate save/revisit, replies sparked by a memory, use across devices |
| Is growth meaningful? | Invites that produce activated groups and overlapping-circle membership, rather than raw link shares |
| Is the experience welcome? | Mutes, ignored prompts, passes, blocks/reports, departures after games, and direct answers about pressure/fun |

Do not adopt an invented industry retention benchmark. Establish a baseline, predefine how much improvement would justify more investment and show uncertainty for small cohorts. A strong directional signal is that several different members initiate the next interaction without founder reminders, week-four participation persists, and groups say they would miss specific shared experiences if the app disappeared.

If only organizers remain active, reduce coordination and invitation burden. If games spike usage then vanish, test whether ordinary moments and plans carry the group between games. If outcomes remain unresolved, simplify the type or its settlement flow. If negativity produces exits, change the mechanic even if it generated comments.

Grow group by group. An invited friend should land on the exact plan or interaction, with sufficient permitted context to understand it and an easy join path. Keep private content behind its intended audience. Consented recap exports and recognizable stickman moments can generate curiosity outside DARE; never auto-share personal rumours or private proof. Test international locales and date/time behavior before making global claims.

Early monetization should not tax basic friendship. After retention is established, optional cosmetics or enhanced recap presentation are hypotheses worth testing. Keep invitations, group access, ordinary memories and safety controls usable without purchases. Avoid paying to regain chat access or undo social penalties.

## 10. Evidence map

Paths below point to the inspected working tree. Line numbers can change as development continues.

| Finding | Source anchor |
| --- | --- |
| Current shell and initial feed | [AuthenticatedApp.tsx](../src/components/app/AuthenticatedApp.tsx), initial screen around 261; shell around 1255–1479 |
| Current bottom navigation and hidden chooser | [BottomNavigation.tsx](../src/components/navigation/BottomNavigation.tsx), around 102–190 |
| Creation taxonomy | [ActionPickerScreen.tsx](../src/components/screens/ActionPickerScreen.tsx), around 43–166 |
| 18+ / public initial profile setup | [ProfileCreationScreen.tsx](../src/components/screens/ProfileCreationScreen.tsx), around 109–122 and 368–420 |
| Circle registry, ownership limits, invitation management | [CircleExperience.tsx](../src/components/circles/CircleExperience.tsx), around 235–274 and 418 |
| Add members without action; mock/inspiration surfaces | [FriendCircleScreen.tsx](../src/components/screens/FriendCircleScreen.tsx), around 394–412, 505–560 and 880 |
| Contextual chat and fixture default | [CircleChatScreen.tsx](../src/components/circles/CircleChatScreen.tsx), around 30 and 196–208 |
| Repeated-like persistence cap | [Repeat-like migration](../supabase/migrations/20261086000000_persist_repeat_post_like_taps.sql), around 41 |
| Like rendering and nonfunctional menu options | [FeedScreen.tsx](../src/components/screens/FeedScreen.tsx), around 231–259 and 2038–2094 |
| Prediction lifecycle and reveal delay | [PredictionFeedScreen.tsx](../src/components/screens/PredictionFeedScreen.tsx), around 274–293 and 793–834 |
| Story dislikes and Hates label | [StoryViewer.tsx](../src/components/app/StoryViewer.tsx), around 1224 and 1307 |
| Event review already present | [EventCreationScreens.tsx](../src/components/circles/EventCreationScreens.tsx), around 37–50 |
| Event detail navigation / organizer prompt UI | [CircleEventsExperience.tsx](../src/components/circles/CircleEventsExperience.tsx), around 82–85, 282–285 and 407 |
| Local recap selection | [EventWrapup.tsx](../src/components/circles/EventWrapup.tsx), around 19 |
| Local highlight storage | [useWeekHighlightsStore.ts](../src/stores/useWeekHighlightsStore.ts), around 38–68; [useFriendsHighlightsStore.ts](../src/stores/useFriendsHighlightsStore.ts), around 29–56 |
| Current jail rule | [CircleJailVotesScreen.tsx](../src/components/circles/CircleJailVotesScreen.tsx), around 55; [Jail migration](../supabase/migrations/20261217000000_circle_jail_sentences.sql), around 43–54 and 124 |
| Court/roast prototypes | [FriendshipCourtScreen.tsx](../src/components/screens/FriendshipCourtScreen.tsx); [RoastJailScreen.tsx](../src/components/screens/RoastJailScreen.tsx) |
| Conflict/favorite mechanics | [RelationshipsScreen.tsx](../src/components/screens/RelationshipsScreen.tsx), around 46–103 and 147 |
| DM menu, moods and freeze | [MessagingScreen.tsx](../src/components/screens/MessagingScreen.tsx), around 3044, 3762, 4918 and 6300 |
| Chat list hierarchy | [ChatListScreen.tsx](../src/components/screens/ChatListScreen.tsx), around 831–917 |
| Games and shared sessions | [GamesRoomScreen.tsx](../src/components/screens/GamesRoomScreen.tsx), around 41–58 and 387–504 |
| Status/customization | [stickmanStatusService.ts](../src/services/stickmanStatusService.ts); [stickmanCustomizationService.ts](../src/services/stickmanCustomizationService.ts) |
| Daily match | [DailyChallengeScreen.tsx](../src/components/screens/DailyChallengeScreen.tsx), around 39 and 167; [DailyChallengeRevealScreen.tsx](../src/components/screens/DailyChallengeRevealScreen.tsx), around 35 and 127 |
| Night room test override | [cant-sleep-room.service.ts](../src/middleware/services/cant-sleep-room.service.ts), around 14–31 |
| Synthetic challenge proofs | [ChallengeRoomScreen.tsx](../src/components/screens/ChallengeRoomScreen.tsx), around 231 and 2319–2327 |
| Birthday entry | [BirthdayRoomScreen.tsx](../src/components/screens/BirthdayRoomScreen.tsx), around 531 |
| Aura policy and surfaces | [auraPolicy.ts](../src/lib/auraPolicy.ts); [AuraSystem.tsx](../src/components/aura/AuraSystem.tsx) |
| Active Darren implementation | [DarrenChatScreen.tsx](../src/components/screens/DarrenChatScreen.tsx), around 114 and 207; [darrenLocalBrain.ts](../src/lib/darrenLocalBrain.ts) |
| Audience context | [circleContext.ts](../src/lib/circleContext.ts), around 25–29; [Circle boundaries migration](../supabase/migrations/20261124000000_circle_content_boundaries.sql), around 68–104 |
| Existing QA record, not new testing | [DARE_FEATURE_INVENTORY.md](QA/DARE_FEATURE_INVENTORY.md) |
| Existing mobile visual evidence | [Event form](../authenticated-create-mobile.png), [Event review](../authenticated-review-mobile.png), [Event before chapter](../authenticated-before-mobile.png), [Activity actions](../authenticated-actions-mobile.png) |

The recommended sequence is intentionally about completing a coherent social experience. DARE has enough raw mechanics to test a distinctive product; the decisive evidence will be whether real groups voluntarily build their next shared story in it.
