# Mobile story rail refinement

Date: 28 October 2026. Design exploration only; application source was not edited.

## Source inspected

- `src/components/screens/FeedScreen.tsx`: FeedStickman around line 377; active rail CSS around 6180; active markup around 7320. The legacy `feed-stories-shell` is hidden and is not the design being refined.
- `authenticated-root-signed-in.png`: existing saved Feed screenshot, used to verify the alternating upper/lower composition.
- `src/components/circles/stickman.css`: shared geometry and fallback face treatment.

## Preserve

The original alternating top-hanging and bottom-peeking figures. Heads remain 80 by 80 CSS pixels with a 2px ring. Body stays 38px wide; upper body is 42px high and rotated 180 degrees before the head. Lower figures start at y=48px; upper figures at y=-12px. Spine is 22 by 2px, arms 15 by 2px at y=8px. No added legs, different mascot, redrawn faces or avatar cards. Photo heads remain upright, matching source behaviour. Existing white own-story, green unseen, grey viewed, yellow dedication rings remain. Existing fallback face is retained and can be previewed through the profile-photos control.

## Proposed changes

- Fixed 88px slots with 16px gaps rather than squeezing four slots into every phone width. Heads remain their original size. A partly visible next friend indicates horizontal swipe.
- 12px names on a shared baseline below the original 148px scene. Costs 25px vertically; assess against first-photo visibility. The optional name control allows comparison.
- Softer top separator, no added card shadows, gradients or coloured background panels.
- Brief original-angle greeting rather than perpetual simultaneous movement. Reduced motion disables all animation.
- Remove eight hardcoded decorative placeholder friends from the real-user rail. Their source behaviour remains in the Current comparison, after the sample story authors.
- Viewed state remains grey without blurring the friend's image.

## Preview

`dare-mobile-story-rail.html` is the in-conversation fragment. Refined rail and Current rail are compared using identical fictional names and public sample portraits; Current is reconstructed from inspected code, not an authenticated production screenshot. The preview only depicts the story rail. Portraits were downloaded from pravatar URLs matching the existing app's sample-asset provider and embedded for offline rendering; they are not the user's contacts.

The interaction locally marks a selected friend as viewed. In the app that state follows viewing the story; the existing StoryViewer and own-story creation flow would remain the destinations.

Verified at 320, 360, 390 and 430 CSS-pixel widths: original 80px heads, fixed proposed 88px slots, horizontal scrolling, no page overflow, variant navigation and viewed-state interaction. No browser runtime errors. Preview is approximately 60 KB and contains no network requests.
