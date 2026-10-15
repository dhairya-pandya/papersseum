# Redesign references and library facts

Date: 2026-10-15. Sources: live fetches of the four sites (HTML, CSS bundles, Playwright computed styles on x.ai/bot), Exa, Context7, npm registry. Items marked (unverified) came from a single search snippet or inference, not from loading the page.

## 1. Design language teardown

### 1.1 x.ai/bot (Grok Bot)

Measured: body `#fff`, text `rgb(10,10,10)`. Nav links 13px/19.5px weight 500, buttons 14px/20px weight 500, body 16/24 weight 400. Letter spacing `normal` on UI text. No text-transform. Loaded fonts: custom variable sans "xVf" (weight 200-800), Geist Mono (100-900), plus a Cursor Gothic face for the Cursor-partner blocks. 121 inline SVGs, 1 video, 0 canvas. No GSAP, Lenis or three detected in the HTML.

- Layout grid: single centred column, max-width 1024px for sections, inner cards capped at 576px / `min(560px,92%)` / `min(420px,85%)`. Tall vertical rhythm, one idea per viewport. Slim top nav, 13px links, one filled-black CTA (Download) and one pale-grey CTA (Contact Sales, about `#f1f0ef`).
- Type: neutral grotesk, light-to-medium weights, sentence case everywhere, mono only for system output (task logs, timestamps). Display lines rely on size and weight, not tracking tricks.
- Colour: off-white page, near-black ink `#0a0a0a`, greys `#404040 / #999 / #dedede / #ebebeb`. Colour appears only inside mock UI (status dots, app icons: `#62a1d8`, `#9bca3e`, `#bd2426`). The page itself has no accent.
- Motion: product-demo vignettes. Chat bubbles type in, a "Working" status pill pulses, an approval chip appears, tabs ("Sales Outbound / Talent Scout / ...") swap a description with a crossfade. Scripted, looped, narrative motion inside cards, not page-level scroll effects. (Described from page copy and DOM; I did not record the animation.)
- Density: low. Large whitespace, cards float on white.
- Borders: 1px hairlines around `#ebebeb` / `#dedede`, radius about 12-16px on cards, pill radius on buttons.
- Imagery: no photography. UI mockups built as live HTML/SVG, one hero video.
- Steal: (a) show the product doing the thing as a looping scripted card, which maps directly to a match replay inside a card. (b) Tab-list of roles ("Give each Bot a job") as a bot roster switcher. (c) Mono reserved for machine output, sans for human copy.
- Avoid: it is light and soft. Our brief is black and white plus accent with heavy motion, so take the restraint and mock-UI storytelling, not the pale palette or the absence of scroll choreography.

Note: x.ai/grok is a plain feature-list page (Chat, Multi-agent, Search, Imagine, a 15-item "and much more" grid, 3-step "Get started"). Same shell, less interesting.

### 1.2 awwwards.com

Measured from CSS: font "Inter Tight" (`--font-1`), base size 14px. Tokens: `--color-primary #222`, `--bg-primary #F8F8F8`, dark theme `--bg-primary #121212` and `--color-primary #eee`, single accent `--color-orange #FA5D29`, success tint `#e0f4d9`. Bundle references GSAP, three/WebGL, canvas, framer-motion.

- Layout grid: wide fluid container, card grids 3 to 4 across, large thumbnails with a 1px frame. Thin header bar with search, profile cluster, orange CTAs.
- Type: Inter Tight at 14px base, tight tracking, sentence case; small uppercase micro-labels ("WEBSITE", "COLLECTION", "SOTD") as category tags. Large numerals for scores (7.31 /10).
- Colour: grey ladder `#222 / #4e4e4e / #7a7a7a / #a7a7a7 / #dedede / #ededed / #f8f8f8`, white cards. Orange `#FA5D29` is used on only 14 rules: score badges, vote CTA, active states, award ribbons. Dark mode is a first-class token swap.
- Motion: hover on thumbnails reveals video preview, staggered card entrance on scroll, counters for scores, filter/sort transitions. Restrained: motion supports browsing. (Hover and entrance behaviour inferred from bundle libraries and known site behaviour, unverified frame by frame.)
- Density: high, card-based; each card is 1 image + 1 title + 1 byline. Metadata lives in tiny uppercase tags.
- Borders: 1px `#dedede` hairlines, hard-edged frames, little shadow.
- Imagery: all other people's work, framed identically. The consistent frame is the system.
- Steal: a single orange accent reserved for score / vote / win semantics. Uppercase 10-11px category chips. Score as large numeral over `/10`. Video-on-hover previews (match replay on hover in a leaderboard row).
- Avoid: ad slots, course and shop blocks, anything that dilutes the one-accent rule.

### 1.3 vercel.com

Measured from the 960KB CSS: Geist Sans (`--font-geist-sans`), Geist Mono (`--font-mono`), and a Geist Pixel variant (`--font-geist-pixel-circle`) for decorative display. Neutrals: `#000` (92 uses), `#fff` (73), `#fafafa`, `#eaeaea`, `#ccc`, `#666`, `#333`, `#1f1f1f`. Accents seen: `#0cce6b` (success), `#de2670` (pink), `#10bcec` (cyan), `#95bf47` (partner green). Shadow-as-border token: `--ds-shadow-background-border: 0 0 0 1px ...`. Current hero: "Agentic Infrastructure".

- Layout grid: 12-col, centred around 1200px, visible grid lines. Sections separated by 1px rules, small "+" crosshair marks at intersections, bordered cells tiling with zero gap.
- Type: Geist Sans, large display at weight 600 with tight tracking (about -0.04em at display sizes), sentence case; Geist Mono for labels, code, status, small uppercase tags at 12-13px with positive tracking. Pixel Geist is a second voice.
- Colour: black and white for about 95% of surface. Colour is functional: green ready/success, red error, blue links, plus at most one gradient moment in a hero. Accent appears as status dot, focus ring, a single glow.
- Motion: subtle. Hairlines draw in on scroll, fade-up text, hover brightens border (white 10% to 30%), animated gradient beams, streaming logs, pulsing status dot. Very little parallax.
- Density: medium-high; spacious inside cells, tight between them.
- Borders: the hallmark. 1px `rgba(255,255,255,0.1)` dark or `#eaeaea` light, box-shadow instead of `border`, radius 6-12px.
- Imagery: almost none. Diagrams, code, tables, logos, product UI.
- Steal: hairline grid with crosshair intersections, shadow-as-border token, mono uppercase micro-labels, status dot with pulse, pixel display face as a second voice (maps to our pixel bot characters).
- Avoid: rainbow gradient hero (breaks B/W discipline), logo walls, mega-menus.

### 1.4 supabase.com

Measured: Inter (`--font-inter`), Source Code Pro, Manrope on some marketing blocks. Colour is OKLCH with a hue knob (`--brand-hue-reference 157.5`, `--primary: oklch(.76 .15 var(--primary-hue))`, `--primary-bright` and `--primary-hover` derived via relative colour syntax). Surfaces: `#1c1c1c`, `#030a0c`, `#ededed`, `#a0a0a0`, `#fff`, `#000`. Side accents seen: `#bda4ff`, `#ffcda1`, `#f1a10d`, `#0070f3`. Three.js appears in the homepage HTML.

- Layout grid: centred about 1200px, 12-col, dark-first. Product cards in a bento with unequal spans, headline above, code or UI inside each cell.
- Type: Inter 600 display, tight tracking, sentence case; Source Code Pro for snippets and CLI; small uppercase mono eyebrows.
- Colour: near-black stage, grey text, ONE green accent used for CTAs, link hover, selected states, glowing underlines, logo. Everything else greyscale.
- Motion: radial glow tracking the cursor on cards, scroll fade-and-rise, animated code typing, marquee, tab switchers with animated underline, a three.js scene (which page: unverified). Inner glow border on hover via mask-composite (known pattern, not confirmed in this CSS).
- Density: medium. Bento hides complexity.
- Borders: 1px `rgba(255,255,255,0.08-0.12)`, radius 8-12.
- Imagery: UI screenshots and SVG diagrams.
- Steal: one hue-parametrised accent (a single `--hue` drives primary, bright, hover via OKLCH relative colour). Cursor-following radial glow on bordered cells. Bento with unequal spans. Mono eyebrow.
- Avoid: green is Supabase's identity, pick a different accent. Skip logo marquee and testimonial walls.

### 1.5 Cross-site synthesis

| Trait | x.ai/bot | Awwwards | Vercel | Supabase |
|---|---|---|---|---|
| Base | white | `#F8F8F8` / `#121212` | `#000` / `#fff` | `#1c1c1c` |
| Accent | none | orange `#FA5D29` | functional green | green OKLCH hue |
| Body font | custom grotesk | Inter Tight 14px | Geist | Inter |
| Mono | Geist Mono | none | Geist Mono | Source Code Pro |
| Hairline | `#ebebeb` | `#dedede` | 10% white / `#eaeaea` | 8-12% white |
| Motion weight | scripted demos | browse-supporting | very light | light-medium, glow |

Common rules: one accent at most, hairlines instead of fills, mono for machine data, sentence case for prose and uppercase only for micro-labels, motion serves comprehension.

## 2. Award-level references (game / AI / arena / leaderboard)

Awwwards pages were read via search extracts (tech tags, palette, scores); I did not load each live site.

1. Spotify Wrapped Party (Active Theory, SOTD 7.31): https://www.awwwards.com/sites/spotify-wrapped-party . Tags: GSAP, WebGL, Firebase, Data Visualization. Borrow: leaderboard and awards screens on an off-white `#efefea` base with a multiplayer compare-up-to-10 structure, and rank-reveal choreography.
2. XOX (makemepulse, SOTD May 10 2026, 7.25): https://www.awwwards.com/sites/xox . Game-as-website, WebGL. Borrow: the board itself is the hero and the navigation (our arena grid as UI).
3. AirShifumi (HANDS, SOTD Jan 27 2021, 7.92): https://www.awwwards.com/sites/airshifumi . AI-run game, 3D/WebGL, gesture input. Borrow: opponent-as-character presence with idle motion.
4. Eyezen Challenge (CPTN. x Merci Michel, SOTD, 8.75): https://www.awwwards.com/sites/eyezen-challenge . Palette is literally `#000` plus one blue `#2779a7`. Borrow: strict black plus one accent, fullscreen game flow, video-driven transitions.
5. GSAP.com (ToyFight, SOTD Oct 26 2023, 7.63): https://www.awwwards.com/sites/gsap . `#0E100F` plus `#0AE448`. Borrow: playful hero with animated characters and cursor; proof a two-colour palette wins at SOTD level.
6. Heron AI (Bearplus, SOTD Oct 12 2026, 7.7): https://www.awwwards.com/sites/heron-ai . GSAP, Canvas API, Webflow, scroll storytelling for an agent product. Borrow: canvas-drawn agent "watching" a model, scroll-pinned narrative.
7. Cyera AI Guardian (Active Theory, nominee on awwwards.com home): https://www.awwwards.com/ . AI product with a guardian character (unverified, seen only as a nominee card). Borrow: one hero entity reacting to the cursor.
8. Vibe Arena (not Awwwards, directly on topic): https://vibearena.gg/ . Single-elimination bot tournament, seeded deterministic 11x11 grid, replays, P4P leaderboard with small-model bonus, tiebreak rule written out as footnotes. Borrow: seed-labelled replays and "watchable record" framing. Companion: https://vibewarz.com/ (terminal-styled bot arena, `~/vibewarz/curve-bot` prompt naming).

Also: E1 World Championship (Awwwards Honorable Mention, pure `#000` palette): https://www.awwwards.com/sites/e1-world-championship . Useful for a black-only leaderboard table.

## 3. Library facts (checked 2026-10-15)

Current npm versions: gsap 3.15.0, @gsap/react 2.1.2, animejs 4.5.0 (MIT), lenis 1.3.26 (MIT), next 16.4.1, react 19.3.1, @dicebear/core 10.7.0 (MIT), @dicebear/collection 9.4.2 (MIT).

### 3.1 GSAP 3.13+

- Licensing: since 3.13 (2025-04-29, Webflow-funded) GSAP and every plugin are free, including commercial use, under the GSAP Standard License ("no charge"). It is not OSI open source, but there are no seat or domain limits. Club GSAP is gone. Do not use `@gsap/business`, `@gsap/shockingly` or `npm.greensock.com` tokens.
- Package: `npm i gsap @gsap/react`. All plugins ship in the public package: `gsap/ScrollTrigger`, `gsap/SplitText`, `gsap/ScrambleTextPlugin`, `gsap/MorphSVGPlugin`, `gsap/DrawSVGPlugin`, `gsap/Flip`, `gsap/Observer`, `gsap/CustomEase`, `gsap/InertiaPlugin`, `gsap/Draggable`, `gsap/MotionPathPlugin`, `gsap/TextPlugin`, `gsap/ScrollSmoother`, `gsap/ScrollToPlugin`, `gsap/GSDevTools`.
- 3.13 notes: SplitText rewritten (about 50% smaller, 14 new features, built-in screen-reader accessibility, `mask` option for reveal effects, `autoSplit` with `onSplit` for re-splitting, usable standalone).
- React: `useGSAP` from `@gsap/react` replaces `useEffect`/`useLayoutEffect`. It creates a `gsap.context()` and reverts everything on unmount.

```tsx
'use client';
import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

export function Hero() {
  const root = useRef<HTMLDivElement>(null);
  const { contextSafe } = useGSAP(() => {
    const split = SplitText.create('.title', { type: 'chars,lines', mask: 'lines' });
    gsap.from(split.chars, { yPercent: 110, stagger: 0.02, ease: 'power4.out' });
  }, { scope: root });
  const onEnter = contextSafe(() => gsap.to('.cta', { scale: 1.04 }));
  return <div ref={root}>...</div>;
}
```

- Next.js App Router rules: any file calling `useGSAP`, `gsap.*` or touching the DOM must be a client component (`'use client'`). Register plugins at module top level in a client file (or one shared `lib/gsap.ts` imported only from client components). No GSAP at module scope in a server component. `useGSAP` config: `scope` (ref, element or selector), `dependencies` (default `[]`), `revertOnUpdate`. Use `contextSafe` for animations created in event handlers or async callbacks so they are reverted on unmount. Context7 confirms these signatures.
- Gotchas: call `ScrollTrigger.refresh()` after `document.fonts.ready` and after route content mounts; use `gsap.matchMedia()` for `prefers-reduced-motion`; re-split SplitText after font swap (`autoSplit: true`).

### 3.2 anime.js v4 (4.5.0)

- Package: `animejs` (MIT, ESM, tree-shakeable). Named exports only; the v3 default `anime(...)` call is gone.

```ts
import { animate, createTimeline, stagger, utils, svg, createScope,
         createAnimatable, onScroll, splitText } from 'animejs';
// subpaths for tree shaking: 'animejs/animatable', 'animejs/layout', ...
```

- Core API: `animate(targets, params)`, `createTimeline()` with `.add()` and position args, `stagger(...)`, `utils.$ / set / random / get / round`, `createScope({ root, mediaQueries })` with `.add()`, `.keepTime()`, `.addOnce()`, `.revert()`.
- SVG: `svg.morphTo(target, precision = 0.33)` for path `d` and polygon/polyline `points`; `svg.createDrawable` for stroke draw; motion path helper.
- Notable v4 features: `createAnimatable` (cheap repeated updates, suited to cursor followers), `onScroll()` observer (`enter`/`leave` thresholds, `sync`, `debug`), `splitText` (chars/words/lines, `wrap: 'clip'`), `createLayout` (layout animation, newer), WAAPI-based `waapi.animate`, draggable, springs, per-property keyframes, ease strings like `'out(3)'`.
- SSR caveats: importing is safe in Next; calling `animate`/`splitText` touches the DOM, so run only inside `useEffect`/`useLayoutEffect` of a `'use client'` file. Wrap in `createScope({ root: ref })` and return `() => scope.revert()` for cleanup (safe under Strict Mode double mount). `splitText` mutates DOM, so revert on unmount.

### 3.3 Lenis + ScrollTrigger

- Package: `lenis` (old `@studio-freight/lenis` is deprecated). React bindings at `lenis/react` (`ReactLenis`, `useLenis`).

```ts
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({ autoRaf: false });
lenis.on('scroll', ScrollTrigger.update);
const tick = (t: number) => lenis.raf(t * 1000);
gsap.ticker.add(tick);
gsap.ticker.lagSmoothing(0);
// cleanup: gsap.ticker.remove(tick); lenis.destroy();
```

- React variant: `<ReactLenis root options={{ autoRaf: false }} ref={lenisRef} />`, then in `useEffect` add `gsap.ticker.add(update)` with `update = (time) => lenisRef.current?.lenis?.raf(time * 1000)` and remove on cleanup. Both snippets are from the Lenis README via Context7.
- Rules: one scroller only; do not combine with GSAP ScrollSmoother. Use `data-lenis-prevent` on nested scrollable panels (leaderboard table, code viewer). Gate Lenis on `prefers-reduced-motion`. Use `lenis.stop()/start()` for modals.

### 3.4 Next.js 16 (16.4.1 on npm)

- React 19.2 in the App Router: `ViewTransition`, `useEffectEvent`, `Activity`. Turbopack default. React Compiler stable (opt-in). Async `params` and `searchParams` required. `middleware` renamed to `proxy`. Caching: `cacheComponents` (replaces `dynamicIO` and the ppr flag), `updateTag()`, refined `revalidateTag()`.
- View transitions: usable in the App Router with no extra install (canary React is bundled). `import { ViewTransition } from 'react'`. Route navigations are transitions, so enter/exit fire on navigation. Next 16.2 added `transitionTypes` on `next/link` and on `router.push/replace` for directional animation. The docs say no config needed; a Vercel skill still shows `experimental: { viewTransition: true }`, so verify on the installed version. Put `default="none"` on every wrapper except the one you want, otherwise each VT fires on every navigation. Put wrappers in `page.tsx`, not layouts. Browser support: Chromium 125+, recent Safari and Firefox; falls back to no animation. Best use here: shared-element morph of a bot avatar from leaderboard row to bot profile with `<ViewTransition name={`bot-${id}`} share="morph" default="none">`.
- next/font: `next/font/google` and `next/font/local`, self-hosted, no layout shift, expose a CSS variable (`variable: '--font-sans'`) on `<html>`. Geist: `import { Geist, Geist_Mono } from 'next/font/google'`. Use variable fonts, `display: 'swap'`, `latin` subset. Await `document.fonts.ready` before SplitText measures lines.

### 3.5 Bot avatars: DiceBear vs custom generator

- DiceBear: code is MIT (`@dicebear/core` 10.x, `@dicebear/collection` 9.x). Deterministic from a seed string, SVG output, runs server or client. v10 import paths differ from v9, so verify on install.
- Style licences are per artist, not MIT. CC0 (no attribution): `pixel-art`, `pixel-art-neutral`, `pixelbot`, `voxel-bot`, `shapes`, `rings`, `thumbs`, `shape-grid`, `stack` and about 40 others. `bottts` and `bottts-neutral` (Pablo Stanley) are "free for personal and commercial use" under his own terms. Check https://www.dicebear.com/licenses/ per style before shipping.
- Recommendation: use DiceBear `pixelbot` or `pixel-art` (CC0) only as placeholder or fallback. For a 5-bots-per-match product where identity is the hook, build a custom SVG pixel-character generator: seeded RNG (mulberry32) from bot id, 8x8 or 12x12 mirrored grid of `<rect>` with `shape-rendering="crispEdges"`, white/grey body plus the one accent as owner colour. Reasons: full control of the monochrome palette, each rect is individually animatable (GSAP stagger), no licence risk, under 2 KB of code.

## 4. Who owns what (GSAP vs anime.js)

Recommendation: GSAP owns page-level and scroll-linked motion. Anime.js is optional and narrow. With GSAP now fully free including all plugins, adding anime.js costs extra bytes and a second mental model. Default to GSAP-only; add anime.js only if you want `createAnimatable` cursor/trail or ambient loops.

| Concern | Owner | Why |
|---|---|---|
| Hero and page entrance timelines | GSAP | one timeline model, labels, `CustomEase` |
| Scroll (pin, scrub, snap, progress) | GSAP ScrollTrigger + Lenis | Lenis fed by `gsap.ticker`; anime `onScroll` would fight it |
| Text (split, reveal, scramble) | GSAP SplitText + ScrambleText | accessible, `mask`, `autoSplit`; scramble not in anime |
| SVG morph / draw | GSAP MorphSVG + DrawSVG | same clock as the timeline, better path matching (judgement, not benchmarked) |
| Leaderboard re-rank, layout shifts | GSAP Flip | mature, interruptible |
| Gesture, drag, inertia | GSAP Observer, Draggable, Inertia | same ticker |
| Route transitions | React `ViewTransition` (Next 16.2) | native, not a library job |
| Cursor follower, ambient bot idle loops | anime.js `createAnimatable` + `animate` (optional) | ergonomic loop-forever micro-motion, `createScope` cleanup |
| Button and chip hover | CSS transitions | no JS |
| Match replay playback | neither: drive from state (turn index) to canvas/SVG | time is data; GSAP only for flourishes like a capture pulse |

Overlap rules: never animate the same element with both; anime.js never reads scroll; one rAF clock (GSAP ticker feeds Lenis); anime.js lives in `components/ambient/*` client files with `createScope` cleanup; GSAP lives in `useGSAP`. If review simplicity matters more than `createAnimatable`, drop anime.js.

## 5. Concrete adoptions for the redesign

1. Palette: `#000` stage, `#fafafa` ink, greys at 5/10/20/40/60% white. One accent, defined as an OKLCH hue var (Supabase pattern), used only for capture / win / live semantics (Awwwards rule).
2. Type: Geist Sans display (tracking about -0.04em), Geist Mono uppercase 11-12px micro-labels with about +0.06em tracking, Geist Pixel (if available through next/font) as a second voice for bot names.
3. Grid: 1px hairline borders via a shadow-as-border token, crosshair marks at intersections, bento arena and leaderboard cells.
4. Motion: Lenis + ScrollTrigger spine, SplitText line-mask headline reveals, ScrambleText on rank and score changes, Flip on re-rank, cursor glow on bordered cells, a scripted looping match vignette in a card (x.ai/bot move).
5. Replays: show the seed as a mono footnote, deterministic (Vibe Arena pattern).
6. Respect `prefers-reduced-motion` via `gsap.matchMedia()` and by stopping Lenis.
