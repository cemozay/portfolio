# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal portfolio site (cemozay.com): Next.js 16 App Router, React 19, TypeScript, next-intl 4, Three.js, Motion (motion.dev). Styling is plain CSS modules with tokens in `src/app/globals.css`; there is no Tailwind.

## Commands

```bash
npm run dev            # dev server
npm run build          # production build; also type-checks
npm run lint           # ESLint
npx tsc --noEmit       # types only (run after a build, or .next/types may be stale)
npm test               # Vitest, tests/unit. private.test.ts reads .next, so build first
npm run e2e            # Playwright against `npm run start` on port 3100: build first
npx playwright test work.spec        # one file. Write project.spec, not "project":
                                     # that also matches the folder name "Projects"
npm run pixels         # redraw the pixel-art screens and portrait; see below
npm run stills         # re-photograph the 3D objects (after a build); see below
npm run check:launch   # go-live check; fails while anything is a stand-in
```

Playwright uses the installed Chrome (`channel: "chrome"`). Project `main` draws 3D with SwiftShader; project `no3d` runs `*.no3d.spec.ts` with 3D switched off; project `alone` runs timing tests (`*.alone.spec.ts`) after all the others. SwiftShader draws on the CPU, so 3D tests slow each other down a lot when several run at once; keep their waits generous rather than raising the worker count.

## Content: `src/data/site.ts` plus `locales/*.json`

Facts that don't translate (dates, links, technologies, which project is live) are in `src/data/site.ts`. Every displayed word is in `locales/{en,tr}.json`, matched by id (`projects.<id>`, `about.jobs.<id>`). `tests/unit/content.test.ts` checks that both files have the same keys and that nothing is empty.

- A project's `standIns` lists the parts that are placeholders (`screen`, `role`, `tech`). `npm run check:launch` fails until all are empty, both projects have `shots`, and Frames is `live` (or `ALLOW_SOON=1`).
- Each app has a few whole screenshots, 640 by 942: `shots` in `site.ts`, in the same order as their lines in `projects.<id>.screens`, which must have one line for each. Order and lines follow the app's store page. The row on a project page shows them as they are, each under its line. Wappi's were cut to that shape from its store pictures: header and content from the top, then the app's own bottom menu, without the iPhone's status bar. Frames' were taken the same way from its development app on the sandbox, showing only open films (Sintel, Spring), never commercial posters or real members.
- Frames' texts never name other apps (such as those a history can be imported from), because its store pages don't either.
- The 3D phone and computer show pixel art instead, so that modern apps suit the old desk: `scripts/pixels.mjs` draws each screen again by hand at 213 by 314, and the portrait at 132 by 132, in 16 colours each, with the site's pixel font. Only photographs and posters come from the screenshots. They are saved beside the originals as `<name>-pixels.png`. After changing a screenshot, change its drawing in that script too, then `npm run pixels`, build, and `npm run stills`.
- Each skill in `site.ts` names the apps or jobs it was used for, shown beside it where the list has the room.
- Facts about jobs and studies come only from Cem: never write that something is still going on, or was finished, without asking. The site doesn't name the city either.
- The site must never show an email address or a mail form. `tests/unit/private.test.ts` searches the build for `mailto:`, `gmail.com` and `emailjs`. Contact is LinkedIn only.
- Text drawn on the 3D computer's screen comes from `useScreenText()` (`src/components/useScreenText.ts`); long words there must fit the screen.

## Locales

`src/i18n/routing.ts` holds the locale list; `src/proxy.ts`, links (`Link` from `@/i18n/navigation`, which adds the locale), the sitemap and the `hreflang` alternates all read it. Adding a locale also needs `locales/<code>.json`, `names` in `LanguageSwitcher.tsx`, the `(en|tr)` pattern in `next.config.ts` (old `/about` and `/contact` redirects), the locale list in `scripts/stills.mjs`, then `npm run build && npm run stills`. A new page goes into `paths` in `src/lib/addresses.ts`; give it metadata with `pageMetadata()`. French was removed on purpose; `next.config.ts` sends old `/fr` addresses to `/en`.

## How the page and the 3D fit together

The page is server-rendered and complete without JavaScript. `SceneCanvas` (a client component around each page's content) loads the scene when the browser is idle, by dynamic import of `src/scene/stage.ts`, onto one fixed `<canvas>`. `src/scene/*` is plain Three.js, no React. Its state reaches components through `useScene()`: `status` is `waiting`, `ready` or `off` (no WebGL, failed, or context lost), and is also on the wrapper as `data-scene`. `createStage()` builds and first draws one thing at a time with `pause()` between, so that a slow phone never freezes for 300 ms (`freeze.alone.spec.ts`); draw pictures for textures with `draw2d()`, which keeps them off the graphics card until then, and wait for the card with `caughtUp()`, never by an action that blocks on it.

- **One desk, one camera.** The computer, disks and phone stand on one desk (`computer.ts`, `keyboard.ts`, `desk.ts`, `disks.ts`, `cable.ts`, `phone.ts`). `views.ts` holds the camera's three views (computer, drive, phone); on the pinned home page scrolling moves between them, using functions from `src/lib/work.ts` (next point). With reduced motion, or when Work is not pinned, each view just scrolls with the page. Shadows are only redrawn when `shadowMap.needsUpdate` is set, so set it when something that casts one moves. `parts()` in `core.ts` joins shapes of one material; use it for anything made of many pieces.
- **Copy to phone.** Work's scroll has a chapter for each app with the same story, timed in `src/lib/work.ts` in steps of the scroll: its disk goes in (`diskIn`), the computer copies it (`copied`, drawn by `os.copy()`), a light runs along the cable with the camera beside it (`lightAlong`, `travel`), and the phone wakes and lifts (`lift`) to show its screens. Between them the phone goes back to its stand, the camera to the computer, and the first disk comes out. The phone's app changes while it sleeps (`onPhone`). A click on "See my work", Frames or Wappi plays that app's story by scrolling through it (`play` in `src/lib/go.ts`), until the visitor scrolls, presses or types; pressed at the computer inside Work, it starts at once from there. For Wappi it skips Frames' chapter where both look the same, at the computer. None of it happens with reduced motion. `canvas[data-light]` says a light is on its way, for the tests.
- **Stills.** Each view has a photograph, `<Still>` (`public/images/stills/*.webp`), shown until the scene is ready and kept when it is off. The scene frames the view exactly where its still is: `frameOf()` in `stage.ts` reads the `[data-still]` element inside its `[data-backdrop]` section. So positions and sizes are set only in CSS (`Still.module.css`, `Work.module.css`), in scene units (`--unit`). The size of each picture in units is in three places: that CSS, `COMPUTER_UNITS`/`PHONE_UNITS` in `stage.ts`, and `size` in `scripts/stills.mjs`. After changing one, or how anything looks, rebuild and run `npm run stills`.
- **Work section.** `Work.tsx` pins the section (`data-pinned`, 500vh tall: one screen, and four to scroll for the whole story; to make it shorter or longer to scroll, change only that height) only with JavaScript, a working scene and at least 600px of height; otherwise it is a plain list. `src/lib/work.ts` maps scroll progress to the app shown (`appAt`), which of its screens the phone shows (`screenAt`) and back (`progressFor`, used when keyboard focus lands on the hidden window). Page and scene use the same functions, so they always agree. While the phone is up, one notch of the wheel or one swipe is exactly one screen, on every computer: `onSteps()` in `src/lib/stepping.ts` takes the scroll over, and `stepFrom()` in `work.ts` says where it leads; everywhere else the page scrolls as always. Playwright's wheel always looks like a mouse, so try touchpads with made-up `WheelEvent`s. The boxes under a window's line scroll to that screen of the app. On a project page the lines are buttons instead (`PhoneButtons`), which call `useScene().show`. `canvas[data-screen]` names the screen shown, for the tests.
- **The computer's screen.** `os.ts` draws a small old web page whose links (Frames, Wappi, About) lead down the real page, like the two buttons in the hero. The screen never holds anything the page doesn't also have, so it is `aria-hidden` and nothing is lost without 3D. Its links work wherever the camera sees the screen, also inside Work, except under a window of the page (`covered` in `stage.ts`). A press reaches the page through `onGo` in `stage.ts` and `go()` in `src/lib/go.ts`. Only scrolling moves the disks (`canvas[data-disk]` names the one that is in, for the tests).

## Motion

Flat interface parts move in hard steps (`steps()` in `src/lib/steps.ts`, a CSS `steps()` timing); only 3D objects move with weight. With `prefers-reduced-motion: reduce` nothing types, turns, floats or fades: check with `reducedMotion()`.

- The name and the text under it are typed by CSS keyframes in `Hero.module.css`, so they start before JavaScript; the buttons are not typed. Letters are hidden with `visibility`, not `opacity`, which would give each one a layer on the graphics card and slow down the 3D. The computer types its own text in `os.ts`. They run only on the first page of a visit: `Opening.tsx` sets `html[data-visited]` after any in-site page change.
- `src/components/Opening.tsx` opens each new page with a window outline whose shadow covers the page; it has `pointer-events: none`, so clicks are never blocked. It sits in the layout, because Next.js only scrolls to the top of a new page if no element of that page is in view already; for the same reason `[data-scene]` must keep a box of its own (no `display: contents`). Never animate the page itself with `transform` or `clip-path`: that would break the fixed canvas and block clicks.
- Links to the top, Work and About are `PlaceLink`s. `goTo()` in `src/lib/go.ts` glides to a place nearby and cuts to one further than 1.5 screens, opening it like a window (`openUp()` in `src/lib/opening.ts`), so that Work's whole story doesn't run past. Don't set `scroll-behavior: smooth` for the page: the browser would then also glide while loading, and `/en#about` would land in the wrong place.
- Project windows open with a run of outlines from the phone (`src/lib/outlines.ts`, called from `Work.tsx`); then their lines appear one by one.
- Things that play once when the visitor reaches them use `onArrival()` (`src/lib/arrival.ts`): typed headings (`Typed.tsx`), the portrait's dots (`DottedPicture.tsx`) and the job rows (`PrintedRows.tsx`). It leaves alone whatever is already on the screen, and everything with reduced motion.
- A link or button with `data-blink` swaps its colours twice before it acts (`Blink.tsx` holds the click for 135 ms, then repeats it). Use it for main actions only. Main buttons look like the computer's keys: `Key.module.css`.

## Colours and type

Tokens are CSS variables in `globals.css` (`--page`, `--glow`, `--text`, `--heading`, `--accent`, `--ink`, `--paper`, `--desk`, `--pixel`, `--reading`, `--pad`, `--screen`). `--desk` and `--desk-dot` also colour the 3D computer's screen, so changing them means `npm run stills`; the page colour is repeated in `manifest.json` and the layout's `themeColor`.

Sizes are in `rem`, and the root font size grows with the window, so on a big monitor the whole page scales together (`tests/e2e/wide.spec.ts` checks up to 3440px). Use `px` only for borders and pixel patterns. Fonts come from `@fontsource` (Departure Mono, IBM Plex Sans), imported in `[locale]/layout.tsx`, not `next/font`: the canvas needs the real family names.
