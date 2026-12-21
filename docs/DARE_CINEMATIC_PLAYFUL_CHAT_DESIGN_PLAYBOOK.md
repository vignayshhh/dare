# Dare Chat Interaction Cards Design Playbook

## Purpose

Use this document when designing or redesigning Dare group-chat interaction cards, message-derived actions, playful Mood Blocks, and the surrounding mobile conversation UI. It records the agreed visual direction from the October 2026 design work: **cinematic social energy with playful, close-friend Gen Z personality**.

The direction is intentionally not a copy of any reference product. Dare should feel like a private group chat where a throwaway message can become a Dare, Prediction, Truth, Deal, or Promise. The design needs to make that transformation feel exciting and socially meaningful while staying fast to scan inside a real conversation.

This is a product-design guide, a UI implementation guide, and a prompt guide for later sessions. Follow the component rules here before creating new styling, mockups, or generated images.

---

## 1. The product idea the design must communicate

The core loop is:

1. Friends talk normally in a private Circle chat.
2. Someone holds a message or opens its overflow action.
3. They choose an interaction type such as Dare or Prediction.
4. They finish the existing creation flow.
5. The result is posted back into the same conversation as a linked interaction card.
6. Tapping the card opens the real interaction.

The card is therefore a **chat artifact**, not a feed post, dashboard widget, vote module, or recap card. It preserves the moment that caused the interaction without taking over the conversation.

The correct emotional reading is: “That message started something.”

The incorrect emotional reading is: “Here is a generic social poll,” “Here is an achievement,” or “Here is a result from a completed activity.”

### Non-negotiable behavior distinction

Use a **Dare Given** card when a Dare is created from the held message. It appears in the chat immediately after creation. It may be open, accepted, or expired depending on actual data. It must not say “Dare completed,” show proof media, or show a completion state unless the product is rendering a separate, real completion message.

Use a **Prediction Open** card when a Prediction is created from the held message. It may show the prompt, source-message provenance, open status, deadline, and a button to open it. It must not show vote-choice buttons, vote totals, voters, progress bars, or a resolved outcome within the card unless that information is actually part of the card’s supported product state.

The same rule applies to Truth, Deal, Promise, Rumour, and Jail. A card is always the entry point to its underlying interaction. It should not impersonate that interaction’s full screen.

---

## 2. The visual target

The visual target has two layers that must coexist.

### Layer A: cinematic foundation

The cinematic layer gives Dare its identity and makes the experience feel more deliberate than a standard messenger.

- Near-black app canvas, usually `#070808` to `#0B0D0E`.
- Graphite card surfaces rather than flat medium gray panels.
- Crisp white or soft off-white primary type.
- A high-contrast, editorial hierarchy: type and the action lead the component.
- Shadows should create depth through darkness and a light inner highlight, not through colorful glow.
- Radius should be rounded enough for a modern mobile app, usually 18–24px, without every element becoming a pill.
- Imagery, if present elsewhere in the chat, should feel candid, warm, close, and social. Interaction cards themselves should generally remain text-led.

### Layer B: playful group-chat personality

The playful layer makes the component feel created by a friend group instead of an adult productivity product.

- Use small doodle marks, handwritten microcopy, compact stamps, source-note treatments, subtle tape corners, quirky tabs, tiny ticket shapes, or a small asymmetry.
- Treat the interaction type as an occasion: `DARE GIVEN`, `PREDICTION OPEN`, `TRUTH ASKED`, `DEAL MADE`, and `PROMISE MADE` should feel like an event in the conversation.
- Use close-friend language sparingly: `group plot twist`, `hot take`, `your move`, `the room has spoken`, `main character moment`, `call it`, and `start it` are good examples.
- A small avatar cluster can imply shared attention or group participation. It must not be used as a replacement for real reaction counts.
- Fun elements should explain or amplify the action. They should not be decorative clutter.

The desired ratio is roughly **70% refined, 30% playful**. Cards should not become theatrical props, noisy poster art, full-screen game panels, or scrapbook collages that are too dense for a scrolling chat.

### Mood Block: teasing, never therapeutic

Mood Block is a lightweight, temporary way for friends to tease one another in a Circle. It is group lore and harmless drama, not a wellbeing feature, serious punishment, emotional intervention, or a heavy moderation state.

- Use a warm, mischievous prompt: `Put them in a mood.`
- Frame the mechanic as a tiny, dramatic pause: `A tiny dramatic timeout for the friend who started it.`
- The selectable states are playful personas: `Villain era`, `Main character`, `Silent treatment`, and `Over it`.
- The active state should state the joke clearly: `Rahul is in his villain era.` followed by a short, temporary explanation such as `temporary drama, maximum lore`.
- A countdown establishes that it is brief. The escape action should be generous and friendly: `Free Rahul early`.
- The implementation must not use clinical, punitive, or isolating language such as `emotional support`, `wellbeing pause`, `tension management`, `discipline`, `cool off`, or `you are blocked`.
- Make the target, duration, and undo action obvious. Users must be able to end it early without friction.

The visual treatment is still premium: deep black canvas, graphite sheet, clean white type, a single rose-pink or periwinkle accent, softly rounded choice tiles, and one small expressive doodle or mark. The joke is carried by the copy and restrained visual details, not by emoji spam, loud gradients, or humiliating social proof.

---

## 3. Color system

### Foundation colors

| Token | Suggested value | Role |
| --- | --- | --- |
| `canvas` | `#070808` | Main chat background |
| `surface` | `#121416` | Primary interaction card |
| `surface-raised` | `#191C1F` | Source note or nested action surface |
| `surface-quiet` | `#22262A` at low opacity | Neutral divider or chip |
| `text-primary` | `#F7F7F4` | Headline and primary action text |
| `text-secondary` | `#B8BDC2` | Source and metadata |
| `text-muted` | `#818890` | Tiny metadata and quiet microcopy |
| `line` | `rgba(255,255,255,0.10)` | Borders and dividers |
| `button-light` | `#F6F6F2` | Main compact CTA |
| `button-dark-text` | `#101214` | CTA text |

### Interaction accents

Use one accent per interaction family. Keep it at 10–20% of the visual area at most.

| Interaction | Accent | Suggested value | Use |
| --- | --- | --- | --- |
| Dare | Dusty rose | `#E799A9` | Label, edge, icon, small doodle, status |
| Prediction | Electric cyan | `#24D3E8` | Label, telescope icon, small line, status |
| Truth | Blush pink | `#EFA7C8` | Label and small conversational mark |
| Deal | Calm sky blue | `#65BCEB` | Label and handshake detail |
| Promise | Soft lavender or butter | `#B9A7F4` or `#F3D777` | Label and small commitment marker |
| Rumour | Muted violet-rose | `#C68AA9` | Label and small whisper motif |

### Color rules

- Do not put a green or orange wash over the whole screen or card.
- Do not use gradients as a substitute for hierarchy.
- Do not use multiple interaction accent colors in a single card.
- Do not apply an accent to every border, label, button, icon, and piece of text at once.
- White CTAs should remain the strongest click target when the interaction should be opened or accepted.
- Friendly playful variants may introduce one secondary accent such as cobalt, butter yellow, lavender, or coral. Use it only for a small tab, a source note, or a doodle.

---

## 4. Typography

### The hierarchy

1. **Interaction label:** 10–12px, all caps or carefully spaced compact title case, 700–800 weight.
2. **Action / prompt:** 20–28px in a normal chat card; 28–34px only for an expanded, featured interaction card. 700–800 weight. Use a friendly modern sans in production.
3. **Source message:** 13–15px, medium weight, 1.35–1.45 line height.
4. **Metadata:** 12–13px, medium weight.
5. **Microcopy:** 10–12px, only where it adds delight or context.

### Editorial versus friendly type

Generated reference images sometimes use large editorial serif headlines. Treat that as a mood reference only. In product UI, prefer the established app sans-serif typography for scan speed, localization, and consistency. A single expressive display face can be considered later for special event covers or marketing, but not for every chat card.

For the fun directions, use a rounded, confident sans rather than a childish display font. The card must still feel like Dare, not like a kids’ sticker app.

### Wrapping rules

- Keep action text to two or three lines in normal mobile widths.
- Do not shrink the action text below 18px to fit a long Dare. Truncate only in the chat card if necessary and show the full text after opening.
- Do not use uppercase for long actions.
- Do not force sparse words into one line by reducing letter spacing aggressively.

---

## 5. Universal linked-interaction card anatomy

Every card should contain these elements in a deliberate order.

### Required

1. **Interaction identity**
   - Type icon plus label: `DARE GIVEN`, `PREDICTION OPEN`, and so on.
   - This must be visible without opening the card.

2. **Action or prompt**
   - The Dare instruction or Prediction statement.
   - This is the largest element.

3. **Source-message provenance**
   - Show that the card came from a real chat message.
   - Formats: `From Priya · “We need a proper entrance.”`, `Built from Rahul’s message · “…”`, or `↳ Based on Meera · “…”`.
   - Quote text should clamp to one or two lines.

4. **Live state**
   - Examples: `Open`, `Open · closes 9:00 PM`, `For Rahul · Open`, `Open · 2h left`.
   - Only show true product data.

5. **Open affordance**
   - A discreet arrow-up-right, a compact white CTA, or a full-card tap target.
   - If a button is used, make the action explicit: `Open Dare`, `Make your call`, `Take the Dare`, `Start it`.

### Optional

- A cluster of 2–3 avatars, used only as a sense of friend-group context.
- A tiny playful phrase such as `group plot twist` or `hot take`.
- A very small doodle, ticket notch, note corner, tab, stamp, or accent rail.
- A simple source-note thumbnail or a message bubble if it materially strengthens provenance.

### Never add by default

- Emoji reaction chips.
- Vote buttons or percentages on an in-chat Prediction entry card.
- A comment count.
- Large media thumbnail inside every card.
- Completion proof, unless it is a separate real completion item.
- A generic `New activity` heading.
- A huge badge plus huge icon plus huge gradient plus huge CTA. One focal action is enough.

---

## 6. Interaction-specific card guidance

### Dare Given

**Primary feeling:** A playful challenge has just landed in the group.

**Lead with:** the action, recipient, and a clear acceptance/open action.

**Good labels:** `DARE GIVEN`, `YOUR MOVE`, `TAKE THIS DARE`, `MAIN CHARACTER MOMENT`.

**Good CTA copy:** `Take the Dare`, `Open Dare`, `I’m in`, `Go on`, `Enter stage`, `Start it`.

**Good supporting microcopy:** `group plot twist`, `the room has spoken`, `scene stealer`, `main character moment`.

**Use rose as the default accent.** A fun variant can use cobalt, butter yellow, or coral only if the chat design system has already introduced that color family.

**Do not:** show proof, a `Dare completed` header, a completion checkmark, or a video thumbnail on creation. Completion is a different message state.

### Prediction Open

**Primary feeling:** Someone is putting a group theory on record.

**Lead with:** the question, deadline, and a call to make a prediction.

**Good labels:** `PREDICTION OPEN`, `MAKE A CALL`, `CALL IT`, `HOT TAKE`, `CALLED IT?`.

**Good CTA copy:** `Make your call`, `Call it`, `Drop your call`, `Open prediction`, `See prediction`.

**Good supporting microcopy:** `the group is watching`, `place your theory`, `hot take`.

**Use cyan as the default accent.** Butter yellow is acceptable for a distinct featured variation but must remain restrained.

**Do not:** show the full voting UI, prediction options, number of voters, or a resolved result within the compact chat card. Open the interaction for that functionality.

### Truth Asked

**Primary feeling:** A private conversation becomes a moment of honesty.

Use blush-pink rather than warning red. Keep the source-message connection strong and copy warm. CTAs can be `Open Truth` or `Say it`.

### Deal Made and Promise Made

**Primary feeling:** A conversation has turned into something accountable.

Use a calmer, more structured card. The source quote remains, but the action can include both parties or the commitment date. Avoid making these look like a contract or a bank product. A small friendly note or a handshake mark is enough.

### Rumour

**Primary feeling:** A playful whisper has become a shared mystery.

Keep the card safe and non-targeting. Avoid designs that imply harassment or public shaming. A muted rose-violet accent, low-key source tag, and `Uncover it` CTA are appropriate.

---

## 7. Five levels of playfulness

Use this scale to select the visual direction for a Circle, occasion, or experiment. Do not mix more than two levels inside one chat view.

### Level 1: Quiet cinematic

- Graphite card, one accent rail, simple source quote, arrow affordance.
- Best for mature groups, dense chats, and utility-first flows.
- Reference direction: source-rail Prediction card.

### Level 2: Cinematic with micro-delight

- Add a small stamp, a tiny handwritten note, 2–3 avatar cluster, or thin doodle trajectory.
- Best default for the primary Dare experience.
- Reference direction: `YOUR MOVE` Dare and `CALL IT` Prediction cards.

### Level 3: Friendly social sticker

- Rounded source bubble, a small bright badge, doodle outline, asymmetrical note or tiny photo-polaroid source treatment.
- Best for casual close-friend Circles and event chats.
- Reference direction: cobalt doodle-polaroid Dare, lavender hot-take Prediction.

### Level 4: Scrapbook moment

- One or two paper-note tiles, tape corners, strong color blocking, compact collage structure.
- Use sparingly for events, birthdays, and group traditions.
- Must still preserve mobile scan speed.
- Reference direction: coral and sky-blue source-note Dare.

### Level 5: High-energy feature moment

- More expressive shape or card frame, strong accent module, playful type scale.
- Use only for an occasion card or a featured active interaction, not every message.
- Reference direction: red-and-cobalt scorecard Prediction.

For normal group chat, Levels 2 and 3 are the preferred range.

---

## 8. The five lighter design directions generated after research

These directions deliberately reduce the earlier heavy “cinema ticket,” “confidential case file,” and “backstage pass” treatment. Choose one direction per experiment, then standardize it across Dare and Prediction cards.

### A. Cobalt doodle-polaroid

- Foundation: graphite rounded card with a loose cobalt outline.
- Fun mechanism: a small source-message polaroid, quick doodle rays, playful rounded type.
- Best for: Dare Given.
- Strength: feels personal and friend-made.
- Risk: can look too scrapbook-like if every card has a photo. Use the polaroid only when the source author avatar adds value.

### B. Lavender hot-take

- Foundation: clean dark card with a lavender slanted `HOT TAKE` sticker and message-bubble source.
- Fun mechanism: asymmetry, small handwritten rays, conversational copy.
- Best for: Prediction Open.
- Strength: instantly communicates group speculation.
- Risk: do not overload with purple surfaces; keep most of the card graphite.

### C. Coral-and-sky scrapbook notes

- Foundation: neutral dark shell holding one source-note tile and one larger action tile.
- Fun mechanism: tape corners, simple paper geometry, a small doodle.
- Best for: Dares derived from a funny message.
- Strength: visually separates source and action.
- Risk: too many tiles will feel like a feed post. Limit to two colored modules.

### D. Red-and-cobalt scorecard

- Foundation: dark card with bright, sparse accent geometry, dots, and small checker details.
- Fun mechanism: energetic type treatment and a game-show-like `CALLED IT?` badge.
- Best for: Predictions in high-energy groups.
- Strength: makes “make a call” feel active.
- Risk: never display fake scores, vote totals, or unrelated game metrics.

### E. Butter group-handshake card

- Foundation: simple rounded charcoal card with a butter-yellow label tab and one white star doodle.
- Fun mechanism: colorful friend circles, collective Dare language, warm simple composition.
- Best for: all-group Dares.
- Strength: friendly, inclusive, and lighter than the cinematic system.
- Risk: colors must remain limited. Avoid rainbow decoration across the whole card.

---

## 9. Chat layout and sizing

Interaction cards live inside a mobile conversation and must obey the chat’s rhythm.

- Content gutter: 16px on standard mobile widths; 20px where the chat shell already uses wide gutters.
- Card width: 100% of the message region for system interaction items, or max 320px if visually attached to a sender bubble. Do not use narrow cards that make the action hard to scan.
- Card minimum touch target: 48px for the entire card or CTA.
- Card padding: 16–20px for normal cards; 20–24px only for featured expanded cards.
- Gap after the source message: 8–12px. The visual proximity must make the origin obvious.
- Gap after the interaction card: 14–20px before the next normal message.
- Source quote: use a subtle inset or source tag; do not make it visually larger than the action.
- CTA: align bottom-right or occupy a full compact row. Do not float it unrelated to the prompt.
- On 360px screens, preserve a minimum 15–16px action type. Avoid two-column metadata rows that can collide.

### Dynamic text behavior

- Clamp long titles in the compact chat card; use the full interaction screen for full copy.
- If a recipient name is long, let it ellipsize before the status.
- Localize deadline formats without breaking the card. Use `9:00 PM` or user-locale formatting; never hard-code GMT labels in the UI.
- Do not rely on line breaks embedded in content strings.

---

## 10. Motion direction

Motion must make the transformation from message to interaction feel satisfying, not slow.

### Recommended transitions

1. User long-presses a message: light 1–2% scale down and a subtle haptic-like visual feedback.
2. Action picker opens: 180–240ms bottom sheet spring, source quote remains visible.
3. New interaction card inserts: 200–260ms fade plus 8–12px upward settle.
4. Card CTA press: 0.97–0.98 scale with 120–160ms return.
5. Small doodle/stamp: optional 2–4 degree settling rotation or line-draw appearance, once only.

### Motion rules

- Use transform and opacity only for enter/exit motion whenever possible.
- Do not animate large background gradients.
- Do not pulse the open state continuously.
- Respect `prefers-reduced-motion`; remove the settling rotation and shorten or remove transitions.
- Avoid slow cinematic zooms inside a scrolling chat.

---

## 11. Implementation notes for the existing codebase

The current Circle chat UI is implemented in:

- `src/components/circles/CircleChatScreen.tsx`
- `src/components/circles/circle-chat.css`
- `src/components/chat/chat-presentation.css`

The source-message interaction behavior already exists in the Circle chat:

- A normal message can be held for about 430ms or opened from its more-actions control.
- `InteractionPicker` presents the interaction types.
- `CircleChatScreen` passes the selected `ChatSource` into the creation flow.
- Interaction cards are emitted as messages with `interaction_kind` and `interaction_id`.
- The card currently renders through `.chat-interaction-card`, `.chat-card-type`, `.chat-card-status`, and the linked source language `From a message · tap to open`.

### Required implementation changes for this design direction

1. Keep the existing data model and navigation behavior.
2. Expand the card renderer so it has interaction-specific visual variants, rather than one generic left-border card.
3. Preserve a compact, real source excerpt from the originating message. The source needs author name plus truncated text.
4. Keep `interaction_kind`, status, and deadline semantics data-driven. Do not invent counts or states.
5. Add a single style variant selection mechanism. Examples: `quiet`, `micro-delight`, `doodle`, `scrapbook`, `scorecard`, or `handshake`.
6. Default to a stable, restrained variant for production. Feature variants can be configured per Circle, event, or experiment later.
7. Ensure whole-card tap opens the interaction while controls remain accessible to screen readers.
8. Do not remove the long-press flow while redesigning card visuals.

### Suggested component shape

```tsx
type ChatInteractionCardProps = {
  kind: ChatInteractionKind;
  title: string;
  source: {
    authorName: string;
    excerpt: string;
  } | null;
  recipientLabel?: string;
  statusLabel: string;
  deadlineLabel?: string;
  variant: "quiet" | "micro-delight" | "doodle" | "scrapbook" | "scorecard" | "handshake";
  onOpen: () => void;
};
```

The actual backend contract should remain the authority. This shape is a presentation guide, not a request to duplicate or replace existing services.

---

## 12. Accessibility and inclusive design

- The interaction type must be communicated by text, not color alone.
- The card must have a descriptive accessible name, for example: `Prediction open: Will Vignesh still arrive last? From Rahul’s message. Opens prediction.`
- Keep contrast high for metadata and source quotes; muted does not mean illegible.
- Decorative doodles, tape, stamps, and paper effects should be excluded from the accessibility tree.
- The card should support keyboard focus and Enter/Space activation.
- The long-press action must have a visible alternative: a more-actions button or keyboard trigger.
- Do not make the full card and its nested CTA competing interactive controls. Either use a non-button card wrapper with a single CTA, or make the full card one button and do not nest another button.
- Ensure card content survives dynamic type and browser zoom. Overflow should produce intentional clamping rather than clipping.

---

## 13. Anti-patterns

Avoid these even if they look impressive in a static render.

1. **Over-cinematic props** — too many tickets, clapboards, lanyards, rough paper textures, and serif display headlines make a chat feel like a poster gallery.
2. **Generic polling UI** — two choices, voter stacks, vote totals, or percentages on the compact interaction card misrepresent the actual product behavior.
3. **Completion contamination** — showing `Dare completed`, proof media, or result checks in a freshly created Dare card.
4. **Decorative overload** — more than one major playful device per card: choose doodle line, ticket edge, source bubble, or sticker, not all four.
5. **Uniform card boilerplate** — every interaction should share structure but have type-specific voice and accent.
6. **Full-screen-card density inside chat** — a chat is vertical and fast. Keep normal cards compact.
7. **Fake social proof** — do not include avatars, reactions, or counts without supporting data and clear meaning.
8. **Bright washes** — no orange or green tint across the entire app surface. The system stays black and graphite.
9. **Unrelated media** — do not attach a random party image merely to make the card more exciting.
10. **Tiny decorative typography** — microcopy must not become the visual priority or unreadable noise.

---

## 14. Image-generation prompt recipe

Use this recipe when generating new concept images. Generate one component or one mobile screen at a time. Do not create a giant mood board when the next decision is about a card.

### Prompt structure

1. State the output format: `ONE isolated mobile in-chat interaction card` or `ONE full 9:16 group-chat screen`.
2. Name the product and context: `Dare private Circle group chat`.
3. Name the action type and its product state: `DARE GIVEN`, `PREDICTION OPEN`, not `completed` unless the state is real.
4. Describe the source-message relationship explicitly.
5. State the visual layer: cinematic foundation plus a chosen playfulness level.
6. Provide exact text content.
7. List forbidden UI: no reaction chips, no poll controls, no vote totals, no unrelated media, no green/orange wash.
8. Demand readable text and a usable mobile hierarchy.

### Reusable prompt template

```text
Generate ONE isolated premium mobile in-chat interaction card for Dare on a near-black background.

The card is posted after a friend long-presses a real Circle-chat message, selects [INTERACTION TYPE], and finishes the creation flow. It is a linked chat artifact, not a feed post, poll, completion result, or dashboard widget.

State: [TYPE LABEL].
Action: [ACTION OR PREDICTION].
Source relationship: [AUTHOR] · “[SOURCE EXCERPT]”.
Status: [STATUS AND DEADLINE].
CTA: [CTA].

Visual direction: [QUIET / MICRO-DELIGHT / DOODLE / SCRAPBOOK / SCORECARD / HANDSHAKE]. Use graphite, soft white, and [ONE ACCENT]. Keep the dark Dare cinematic foundation but use [SPECIFIC PLAYFUL DEVICE] for close-friend energy.

Do not include emoji reactions, vote choices, vote totals, fake counts, random media, green/orange screen wash, completion language, or unreadable tiny text. Make the interaction type and the action the visual lead.
```

---

## 15. Research performed for this direction

Research was used to understand contemporary close-friend social-app patterns, not to copy layouts or branded visual systems.

### Sources checked

1. **Locket official site** — https://locket.com/
   - Used for the “best friends first” framing and intimate small-network product posture.

2. **Locket app flow reference** — https://www.lazyweb.com/company/locket
   - Used to inspect the existence of real product flow references and close-friend mobile interaction patterns.

3. **Yope safety guide** — https://www.esafety.gov.au/key-topics/esafety-guide/yope
   - Used to understand its private-group, photo-sharing, chat, sticker, text, drawing, and group-specific interaction model.

4. **BeReal UI reference** — https://www.refero.design/screens/9ea5bd18-cf47-4c54-8d82-022945012f25?source=screenshots-similar-app-00a55f2d-a02e-434a-b258-f223a295b2c4
   - Used as a reference for directness, candid social content, and sparse core UI.

5. **BeReal product analysis** — https://assets.nextleap.app/submissions/Nextleapteardown-bb13e100-5cb3-4e98-b45b-dc939483f026.pdf
   - Used to observe photo-first friend interactions and straightforward navigation principles.

### Research conclusions applied here

- Close-friend apps feel social because the source content is real and the group is small, not because every surface is overloaded with decoration.
- Casual, visual, friend-led cues such as source-message previews, photo-polaroid treatments, tiny avatars, and small handwritten details add warmth when used sparingly.
- Direct participation language beats abstract labels. `Make your call`, `Take the Dare`, and `Start it` are clearer and more fun than `View activity`.
- Authenticity matters: the card should visibly connect to the message that created it.
- Dare should keep a darker, more cinematic base than those apps so it remains coherent with the wider Circle and Events UI.

---

## 16. Locked visual references: Circle chat and playful Mood Block

These local assets preserve the agreed screen-level direction. Use them as a style and hierarchy reference, not as a pixel-for-pixel implementation target. They are intentionally kept beside this document so later sessions can inspect the exact visual language rather than reconstructing it from prose.

### A. Circle chat with message-derived interactions

![Circle group chat with linked Prediction and Dare cards](design-references/chat-mood/circle-chat-linked-interactions.png)

Asset: `docs/design-references/chat-mood/circle-chat-linked-interactions.png`

**Carry forward**

- Near-black mobile chat canvas with a compact, familiar group-chat header and persistent composer.
- Ordinary speech bubbles remain the background rhythm; interaction cards interrupt the conversation like a meaningful group moment.
- Interaction cards use graphite surfaces, generous 18â€“22px radius, one muted accent, short source-message provenance, and a strong action line.
- The Dare and Prediction cards feel related without becoming identical: Dare carries rose/red energy; Prediction carries cyan/blue energy.
- Use the source message as the bridge between chat and interaction. Do not redesign the card as a feed post, poll, or results dashboard.

**Do not carry forward**

- Decorative emoji reactions or reaction-chip rows. They were not approved for this redesigned chat language.
- Any fake vote totals, fake social proof, completion state, or unrelated media embedded in a newly created interaction card.

### B. Playful Mood Block picker

![Playful Mood Block picker](design-references/chat-mood/mood-block-picker-playful-tease.png)

Asset: `docs/design-references/chat-mood/mood-block-picker-playful-tease.png`

**Screen recipe**

1. Keep the Circle conversation visibly behind a dimmed scrim so the action still feels rooted in the group.
2. Use a bottom sheet with rounded top corners and a graphite surface; do not present a full-screen warning or an alarming modal.
3. Lead with `Put them in a mood.` and the line `A tiny dramatic timeout for the friend who started it.`
4. Show four large, clearly tappable persona tiles: `Villain era`, `Main character`, `Silent treatment`, and `Over it`.
5. Give each tile a small hand-drawn-style symbol and a controlled accent, while retaining white labels and dark surfaces.
6. Keep the confirm CTA white, direct, and lighthearted. It should create the playful state, never imply punishment.

### C. Active playful Mood Block

![Active playful Mood Block](design-references/chat-mood/mood-block-active-playful-tease.png)

Asset: `docs/design-references/chat-mood/mood-block-active-playful-tease.png`

**Screen recipe**

1. Show a compact, anchored card above the composer rather than obscuring the whole conversation.
2. Lead with the temporary persona: `Rahul is in his villain era.`
3. Keep the explanation concise and collective: `temporary drama, maximum lore`.
4. Pair the countdown with a generous exit control: `Free Rahul early`.
5. Use one tiny playful device only: a doodle burst, a taped-note corner, or a small status mark. The active state must remain legible in one glance.
6. Do not add emoji reaction chips, sad-face language, emotional-care copy, or a large blocking wall. The mood remains a joke friends can reverse.

### Reference preservation rule

When generating a later variant, state what is changing and retain the rest of the recipe. For example: `keep the playful Mood Block hierarchy and deep graphite sheet; change only the persona accent from rose to periwinkle.` This prevents a single experimental render from silently changing the product tone.

---

## 17. Final review checklist

Before shipping or generating any new card, answer all of these.

- Is this card tied to a real message-derived interaction?
- Does it show the correct actual state, not a made-up result or count?
- Is the interaction type recognizable in under one second?
- Does the action/prompt have the strongest hierarchy?
- Is the source-message relationship visible but secondary?
- Does it fit the mobile chat width without becoming a feed post?
- Does it use one accent family and a dark graphite foundation?
- Is the fun device limited to one main motif plus perhaps one micro-detail?
- Are CTA, touch target, contrast, and screen-reader label clear?
- Have emoji reaction chips, fake vote UI, random media, and completion language been excluded where inappropriate?
- Does it feel like Dare rather than a copy of Locket, Yope, BeReal, a game, or a ticketing product?

If any answer is no, simplify the card before adding more styling.
