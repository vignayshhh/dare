# DARE official website concept

A standalone marketing website in the project root. Its source, assets, scripts and research live here; the existing DARE application remains a separate project.

## Run locally

Requires Node.js 20 or newer. No dependency installation is needed.

```powershell
cd dare-website
npm run dev
```

Open http://127.0.0.1:4173. `PORT` can select another port. The preview server binds to the local machine and serves only production page files and assets; research and repository files are not served.

## Verify and build

```powershell
npm test
npm run build
```

The static integrity check validates required files, local HTML/CSS/JavaScript references, anchor targets, duplicate IDs and JavaScript syntax. It does not replace browser testing of interactions, accessibility or responsive layout.

The repository's existing `jsdom` development dependency also supports a DOM unit suite:

```powershell
node interactions.test.mjs
```

It exercises all card tabs, keyboard navigation, voting/reset/focus, the 50,000-tap Multilike cap, recurring 50-like celebrations, 25-like colour changes, the optional celebration-preview shortcut, theme persistence and unavailable storage, app-dialog open/backdrop calls, event chapters, motion preferences and absence of social network calls. It does not load a browser or certify layout, real modal focus trapping, Escape handling, or native dialog-form behavior. The deployed website itself has no `jsdom` dependency. If a restricted environment blocks the syntax checker from spawning Node, `npm test` reports that limit; run `node --check app.js`, `node --check stickmen.js`, `node --check product-previews.js` and `node --check assets/icons.js` directly.

The build replaces this website's `dist/` directory and copies only `index.html`, `styles.css`, `app.js`, `stickmen.js`, `stickmen.css`, `product-previews.js`, `product-previews.css` and `assets/`. Research, development scripts and this README are excluded. The built files are deployed separately from the app at https://dare-showcase.vercel.app.

The hero uses a muted, looping portrait video of friends filming a night out, with a local still for reduced motion and loading fallback. Source: [Pexels clip 8688889 by ANTONI SHKRABA production](https://www.pexels.com/video/people-having-a-party-8688889/). The [Pexels license](https://www.pexels.com/license/) permits free use on websites and in product promotion without required attribution. The video is illustrative stock footage; the people shown are not DARE users or endorsers.

## Product previews and evidence

The November 2026 refresh was checked against fresh, authenticated QA-account views of Feed, Circle home, Circle Wall and Chats. The story starts with sharing photos with your friend group, then introduces Multilikes and develops dares and predictions from group-chat exchanges. It uses the app's local Outfit font (license in `assets/Outfit-OFL.txt`), charcoal and off-white surfaces, coral details, lowercase wordmark without a dot, current feed imagery and Circle scrapbook assets. Mint styling has been removed at the user's request. The functional Multilike heart retains the app's complete colour cycle.

The Circle Wall follows the private-photo section directly. Photo interactions mirror the app: a physical double-tap adds one like; each heart tap adds another. Chat and closing figures use different existing activity props and motions; Wall figures use `WallStickman.tsx` pose paths.

The tug uses the current `PromiseTugFigures.tsx` rig, `promise-tug.css` shared 2.8-second pull clock, and cinematic card sizing: cropped bodies, bent elbows, fixed crew lanes and a moving colour split. Voting adds a figure to the chosen side. Friendship Jail uses the current `CourtStickman.tsx` geometry with the Circle Jail scale and all five idle activities: pacing, reading, sitting, sleeping and exercising. Activities change at the app's random 9–13-second interval. The website retains its neutral/coral palette and illustrative friends.

The Event preview follows the same photos, Dare and prediction through three distinct Before, During and After compositions. Sample content is illustrative, including the app's existing showcase examples visible in the signed-in QA session.

The website previews are source-derived recreations of DARE's component language, using fictional names, sample photographs and example activity. Stickman geometry, text-card structure, Multilike treatment and Jail styling are based on the repository's existing components. They are not screenshots of a live authenticated Circle and are not evidence that depicted friends, votes or events exist.

Interactive votes, reactions and other demonstrations on this website run locally. They do not send social actions to DARE users or create an account. The current repository's product guide dated 29 October 2026 is the basis for feature copy. Older screenshots, QA reports and the existing public application deployment may show earlier navigation or behavior.

Any link to the existing public DARE app opens that separate deployment. It does not deploy this website or guarantee the public app matches this repository. No App Store or Google Play release is inferred from the presence of native wrappers.

## Research

See `research/` for the product, design and reference-site findings. `documentation-coverage.txt` records the authored documentation read; `product-research.txt` explains scope, feature mechanics and historical contradictions. Asset provenance and visual-source notes are retained with the research rather than included in the public build.
