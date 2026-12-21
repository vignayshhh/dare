# DARE — product understanding

Audit date: 10 November 2026. Scope: feature experience and investor presentation, using the signed-in QA account. Guest mode is excluded. This document records understanding and recommendations; it does not authorize changes to the main screens.

## The product in one sentence

DARE turns a friend group's everyday moments and conversations into things they can react to, take sides on, do together and remember.

The strongest organizing idea in the repository is “your group chat, with a plot.” That is more useful than introducing DARE as a feed plus messaging plus many different games. Feed supplies moments, Play supplies participation, chat supplies context, Activity supplies the next action, and Circle supplies the shared group identity.

The proposed initial audience is intact young-adult friend groups. The strategy discusses a broad Gen-Z audience, while the current entry experience requires 18+. For an investor discussion, use an 18+ starting cohort rather than implying the product currently serves every Gen-Z age.

## How the main destinations fit together

| Destination | User's question | Main journey | Important connection |
| --- | --- | --- | --- |
| Feed | What have my friends been doing? | Browse Moments and Stories; react; open comments; start an interaction from a moment | Gives Play a social reason to exist |
| Play | What are we taking sides on? | Read a card, vote, inspect context, revisit status/outcome | Turns passive viewing into participation |
| Create | What can I start? | Choose post, Dare or a text-card family; complete its specific creation flow | Should use the same names as the destination where the result appears |
| Chats | What are we talking about? | Open a friend or Circle conversation; respond; turn a message into an interaction | Keeps an activity connected to its original conversation |
| Circle | Who are my people, and what is our shared story? | See members, activity, plans, memories and history | Connects today's interaction to a continuing group |
| Activity, reached from the feed | What needs me? | Social/Play, Received/Sent; answer or respond to an item | Separates an actionable request from general browsing |

The main navigation was reachable at 320, 360, 390 and 430px widths in this audit. That proves access to the destinations, not completion of every journey within them.

## Status vocabulary

- **Fully working, bounded check:** the named observed journey completed. It is not a guarantee about the entire feature.
- **Working with demonstration data:** sample content displays or supports its intended browsing interaction.
- **Simulated but convincing:** an explicitly labelled local action produces a coherent response.
- **Partially implemented / partially verified:** a feature exists, but an important step is incomplete or was not replayed in this audit. The evidence column distinguishes those cases.
- **Broken observed journey:** a visible action or layout produced a demonstrable problem.
- **Not implemented:** presented as a concept or disabled idea in the inspected experience.
- **Not required for the demo:** can be valuable later without being a prerequisite for this meeting.

“Historical QA” below means repository reports, mainly October 2026. Those reports are useful context, not a fresh pass for today's interface. No feature is called fully working solely because documentation describes it.

## Feature inventory

| Feature | Purpose and access | Journey / dependencies between features | Status and evidence |
| --- | --- | --- | --- |
| Sign-in and returning session | Enter the actual friend account | Sign in → selected Circle → feed; repeat visit returns to the app | **Fully working, bounded check:** QA A sign-in and repeat page opening observed. New registration/reset not replayed |
| First-time profile and age entry | Establish identity and participation expectations | Create identity → 18+ consent → initial group experience | **Partially verified:** documented and inspected; existing QA account bypasses first-time steps |
| Circle selection and membership | Establish the audience for shared activity | Select/join Circle → its people and content → switch groups | **Partially verified:** active QA Circle observed; fresh joining, removal and cross-group journey not exercised |
| Main feed | Everyday friend moments | Scroll photo/video/audio posts → react/comment → inspect related activity | **Working with demonstration data:** feed browsing observed; real posting not submitted in this audit |
| Photo carousel and media viewer | Let one moment contain several images | Swipe within post → expand media → return without losing place | **Partially verified:** visible controls and historical QA; complete current gesture replay outstanding |
| Multi-like | Express enthusiasm beyond a binary like | Repeated taps → changing count/colour/animation → inspect contributors | **Working with demonstration data / partially verified:** expressive UI exists; historical interaction evidence. Sample counts can be attributed misleadingly to the QA viewer |
| Comments, replies and sharing | Extend a moment into conversation | Open sheet → write/react/reply or choose a chat → return to post | **Broken observed sample continuity:** a newly entered sample comment disappears when the sheet is closed and reopened. Live friend-comment persistence not retested |
| Post-to-Play entry | Give play a specific social origin | Post action → choose interaction → source remains attached | **Partially implemented demonstration:** sample action explains the preview and directs the person toward a real post rather than completing a connected sample loop |
| Stories | Temporary, visual updates from friends | Open story → advance/pause/close; real stories can receive reactions/replies | **Working with demonstration data:** Maya's labelled sample story loaded and closed at all four audited widths. Sample reactions/replies are intentionally not offered |
| Story creation/editing/dedication | Make a visual update or celebrate a friend | Choose media → text/music/drawing/effects → choose audience → publish | **Partially verified:** substantial documented feature and older QA; no new story published in this pass |
| Close Friends | A smaller sharing audience | Manage relationship → use audience selector → view eligible Stories | **Partially verified:** documented; no relationship changes made. Distinct from membership in a Circle |
| Hosted polls / media Verdicts | Ask friends to choose between two options on shared context | Story or chat → poll → select option → results/close | **Partially verified:** current intended home is Story/chat. No fresh eligible hosted poll was exercised; do not promise this in a live script yet |
| Play feed and filters | Browse open, actionable and completed social cards | Select card type/status → read card → take a side → inspect result | **Fully working, bounded filter check:** Predictions and Completed selectors changed. **Broken small-phone layout:** first Promise overlaps voting content at 320×568 |
| Predictions | Make a claim about what will happen | Pick subject and claim → friends vote → due time → recorded outcome | **Partially verified:** current filters and examples observed; full fresh outcome journey not replayed |
| Deals | Attach agreed stakes to an outcome | Propose terms → relevant friend responds → group follows → resolve | **Partially verified:** creation option and examples inspected; consent and final result not freshly replayed |
| Promises | Put a commitment on record | Make promise → friends predict keep/break → follow through → outcome | **Simulated but convincing, bounded check:** sample WILL BREAK selection visibly confirmed. Long-term completion not demonstrated |
| Rumours | Let friends assess a light social claim | Start claim → believe/cap → later confirmation or rejection | **Working with demonstration data:** visible samples; repeated near-identical examples weaken the curated story. Avoid harmful real-person allegations |
| Custom cards | Give the group any two-sided prompt | Write prompt/options → friends choose → voting closes | **Partially verified:** creation choice and retained cards exist; visible Completed classification needs review |
| Truths | Invite a friend to reveal something, then let friends react | Ask → recipient answers/passes → answer becomes social content → Truth/Lie voting | **Simulated but convincing response:** Activity → answer → review → “Truth, told” observed, with explicit preview disclosure. **Partial continuity:** the same Activity request remains pending; real response delivery and closed-voting grouping are not freshly verified |
| Direct Dares | Turn a challenge into something a friend does | Create → recipient accepts/passes → captures proof → completion → audience response | **Simulated but convincing response:** sample invitation → accept → attach prepared image → review → “Dare, done” observed. No real proof delivered. Newer product direction removes the old challenger-review requirement |
| Community Dares | A repeated challenge shared by several people | Choose challenge → join batch → daily proof → complete or miss deadline | **Partially verified:** extensive historical QA. Repeated-day lifecycle is unnecessary for the main investor story |
| Activity: Social | Find reactions, invitations and updates | Feed notification control → Social → related destination | **Working with demonstration data:** mixed sample/QA updates observed; repeated historical alerts and nameless rows hurt readability |
| Activity: Play | Find pending obligations | Received/Sent → choose request → answer/respond → return | **Partially implemented sample continuity:** both sample response screens complete, but the completed Truth still appears as pending on return |
| Friend messaging | Continue one-to-one conversation | Chats → friend → read/reply/media/options → return | **Fully working, bounded read/draft check:** QA conversation opened; a draft was entered and cleared without sending. Historical QA supports more; fresh delivery intentionally excluded |
| Contextual Circle chat | Generate shared play from real conversation | Circle chat → message action → create interaction → linked card/receipt | **Partially verified:** central documented differentiator; complete current demonstration path still needs rehearsal |
| Conversation games | Give friends a structured shared activity | Chat options → Games → invite/join → rounds | **Partially verified:** existing feature and historical QA; optional for the pitch |
| Temporary chat invites | Bring another friend into a bounded conversation | Invite → accept → temporary membership → leave/end | **Not required for the investor demo:** historical functional evidence; not exercised here |
| Mood Block and freeze | Playful, reversible social constraints | Chat options → choose temporary state → see effect → reverse/end | **Partially verified:** documented and historically tested; explain consent and reversibility if shown, keep outside opening |
| Circle members and stickmen | Make the group recognizable and expressive | Circle → member → profile/customization/relationships | **Working with demonstration data / partially verified:** visual identity is distinctive; mixed cover-photo portraits and actual QA members can confuse group membership |
| Circle plans / Events | Give the group a common occasion | Make plan → invite/RSVP → before/during/after → shared moments | **Partially verified:** entry and current layout inspected; full RSVP-to-recap journey not freshly verified |
| Circle Memories | Keep a lasting shared history | Collect moments → open album → add/revisit | **Broken observed availability:** Memories could not load for the QA Circle. Static example albums are visible; they are not proof of a working album journey |
| Play Collections | Curated lists of favourite social cards | Circle → Collections → themed list | **Not implemented as a complete feature:** the destination describes a coming-soon concept; home presentation can look finished |
| Circle archive and highlights | Revisit meaningful outcomes | History/highlight → source interaction or media | **Partially verified:** mixed history present; not every source-opening path was replayed |
| Birthday rooms | Make one friend's birthday a group occasion | Room entry → birthday content/contributions → celebration | **Partially verified:** documented and historical surface evidence. Useful optional narrative, not current proof of the entire journey |
| Daily Match Hour | A shared time-based reason to participate | Time-based entry → shared challenge/match | **Not required for demo:** current chat entry is intentionally hidden according to newer notes; older QA saying it is visible is stale |
| Can't Sleep | A late-night social occasion | Time-window entry → participate with available friends | **Not required for demo:** similar hidden-entry status; do not wait for a time window in the meeting |
| Friendship Court / Roast concepts | Theatrical group interactions | Discover through feature hub → preview scene | **Working with demonstration data / concept:** clearly separate preview theatre from completed social flows |
| Jail | A playful group consequence | Case → group decision → temporary restriction → release | **Partially verified:** substantial documented mechanic; optional depth, too much explanation for the opening |
| Relationships | Express changing friend dynamics | Member/profile → alliance, rival, favourite or conflict | **Partially verified:** documented and inspected; do not treat cosmetic relationship labels as evidence of group retention |
| Darren | Help suggest interactions from conversation | Chat/consent → suggestion → human confirmation | **Partially verified:** off-by-default/consent-led feature. No claim of proven human-level understanding; leave out of the core demo |
| My Day | A stylized personal-day vignette | Chats moon control → preview day/audience | **Working with demonstration data:** a local concept; audience controls should not be described as functioning sharing |
| Profile, friends and search | Make people discoverable and recognizable | Circle profile control → own profile → friends/search/edit | **Fully working, bounded profile-open check:** QA identity and two friends displayed. Editing/new friendships not performed |
| Aura and customization | Recognize participation and add personality | Profile → Aura/details → stickman customization | **Partially verified:** visible score/customization entry; Aura is not spendable money or proof of real engagement |
| Settings and preferences | Control presentation and participation | Profile settings → appearance/privacy/notifications | **Partially verified:** documented; secondary to investor-demo readiness |
| Prank / impersonation ideas | Additional playful concepts | Disabled or conceptual entries | **Not implemented / not required:** do not imply available functionality |
| Live typing, presence and push delivery | Social immediacy | Background signals during messaging | **Not required for the investor demo:** absence would not make the core demo broken |

## The five most important journeys

### A. Moment → participation

A friend shares an everyday moment. Another friend reacts, starts a Prediction or Dare from that moment, and others can see the original context. The distinctive point is that the source is not lost when the activity moves to Play. Today, sample source actions and separate preview cards do not consistently demonstrate one uninterrupted story.

### B. Invitation → response → social payoff

A friend asks a Truth or gives a Dare. Activity makes the next action obvious. The recipient answers or supplies proof at their own pace. The finished result becomes something friends can react to. The demonstration needs both the recipient's clear action and the group's subsequent payoff; showing only a create form leaves the value incomplete.

### C. Conversation → commitment → outcome

A chat message becomes a Promise, Prediction or Deal. Friends participate, then later discover what happened. This is the strongest answer to “why not just use a group chat?” It depends on visible continuity, understandable status and a useful outcome, not on live typing indicators.

### D. Plan → shared experience → memory

A Circle makes a plan, participates and saves the resulting moments. This extends DARE beyond isolated mini-games. It should remain a secondary illustration until the specific plan and memory steps are rehearsed and available.

### E. Familiar people → recurring group identity

Profiles, stickmen, expressive reactions and the Circle make the experience feel like the same people returning. Different photos for the same name, sample people mixed with QA identities, and unexplained static counts undermine that identity.

## Documentation reconciled

Primary product material: [complete feature guide](../DARE_COMPLETE_PRODUCT_AND_FEATURE_GUIDE_2026-10-29.txt), [product strategy](../DARE_PRODUCT_STRATEGY_2026-10-25.md), [screen architecture](../DARE_SCREEN_ARCHITECTURE_V2_2026-10-25.md), [feature aggregation plan](../DARE_FEATURE_AGGREGATION_IMPLEMENTATION_PLAN_2026-10-28.txt), [Circle implementation](../CIRCLES_IMPLEMENTATION.txt), [contextual chat](../CONTEXTUAL_CIRCLE_CHAT.md), [chat design playbook](../DARE_CINEMATIC_PLAYFUL_CHAT_DESIGN_PLAYBOOK.md), [Events acceptance matrix](../dare-events-acceptance-matrix.md), [hidden chat entries](../CHATLIST_TEMPORARILY_HIDDEN_FEATURES.txt), [QA inventory](../QA/DARE_FEATURE_INVENTORY.md), [QA report](../QA/DARE_QA_REPORT.md), and [continuation notes](../QA/DARE_QA_CONTINUATION_HANDOFF.md).

Important conflicts were resolved in favour of newer product decisions and observed screens: five current bottom destinations; Activity for unfinished requests; hosted media polls rather than a standalone Verdict destination; direct Dares without the old required challenger review; and temporarily hidden Daily/Cannot Sleep entry points. Historic QA conclusions about older journeys are not applied automatically.

The repository contains additional implementation and performance material. It was discovered and selectively inspected earlier, but is not reproduced here following the founder's instruction to focus on features. This report is a broad product inventory, not a claim that every documented feature was fully exercised in the current session.
