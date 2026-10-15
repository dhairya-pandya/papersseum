# Papersseum Arena Redesign: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Papersseum web frontend as a visual, motion-led arena site. It has a new grid logo, customisable pixel bot characters, a re-presented participant docs hub, and GSAP plus anime.js choreography. Routes, data, backend contracts and participant resources stay unchanged.

**Architecture:** Server components still own every Supabase read (`lib/queries.ts` is unchanged). All motion lives in client islands that wrap server-rendered content, so a page works with JavaScript disabled and with reduced motion on. One shared arena renderer (canvas board plus an SVG character overlay) powers the home hero, the match viewer and the "how a match works" story. A seeded character generator gives every bot a stable pixel character, and owners can override it in the Bot Forge.

**Tech Stack:**
- **Framework:** Next.js 16.4, React 19.3, CSS with design tokens plus CSS Modules (Tailwind v4 stays installed but unused).
- **Motion:** GSAP 3.15 with `@gsap/react` 2.1 (ScrollTrigger, SplitText, ScrambleText, Flip, DrawSVG, CustomEase, Observer); anime.js 4.5; Lenis 1.3.
- **Fonts:** Geist, Geist Mono and Geist Pixel, the last only if it's available (verified in Task 1).
- **Testing:** Vitest for unit tests, Playwright for page checks.

**Spec:** this folder. The design lives in `README.md` and `01` to `07`. Research is in `research/repo-audit.md`, `research/skills-and-vault.md` and `research/references.md`. The logo source is the 3x3 plus mark the user supplied on 2026-10-15.

## Global Constraints

- No em dashes or en dashes in any file, comment, copy or commit message.
- **Scope:** this plan is the frontend. The application backend (server actions, route handlers, worker code, CLI) is `09-backend-implementation-plan.md`. Supabase schema and GCP belong to a teammate; anything needing a schema or infra change goes in `10-db-asks-for-infra-owner.md`, never into a task.
- **Multi-page site:** every section is its own route with its own URL; the cell-wipe transition runs between routes. Scroll-driven storytelling is on Home only. Routes: `/`, `/leaderboard`, `/matches`, `/matches/[id]`, `/bots/[name]`, `/me`, `/me/forge`, `/me/versions`, `/me/inbox`, `/me/settings`, `/docs`, `/docs/[slug]`, `/learn/...`, `/status`, `/admin`, `/privacy`, `/terms`, `/sign-in`, plus error and 404. The pages after `/me/forge` are built in plan 09 Task W1 on this plan's design system.
- **Participant resources:** `COMPETITION.md`, `README.md`, `papersseum/templates.py`, `examples/*`, `resources/**` and the text of `getting-started` keep their content word for word. We control only how they're displayed.
- **Colours:** keep the current palette. Light theme is `--bg #fafaf8`, `--surface #ffffff`, `--text #111111`. Dark theme is `--bg #121212`, `--surface #181818`, `--text #e8e8e6`. The player colours are the only chroma: `#ff4d5e`, `#4d9dff`, `#35e07f`, `#ffd23f`, `#b36bff`. They must stay identical to `papersseum/render.py`.
- **Token names:** `--bg --surface --text --muted --rule --rule-soft --up --down --mono` keep their names and meaning, because `app/learn/learn.css` (merged in #14) uses them.
- **Fonts:** keep Geist (body and display) and Geist Mono (machine data only: seeds, ticks, Elo, code). Add Geist Pixel for bot names and score moments if Task 1 confirms the package ships it. Otherwise use Geist Mono.
- **Motion tokens:**

  | Kind | Values |
  |---|---|
  | Durations | 70, 140, 240 and 420 ms, plus a 1.6 s loop and a stage range of 0.8 to 2.0 s |
  | Default ease | `cubic-bezier(0.23, 1, 0.32, 1)` |
  | Swing ease | `cubic-bezier(0.32, 0.72, 0, 1)` |
  | Move ease | `cubic-bezier(0.77, 0, 0.175, 1)` |
  | Press scale | 0.96 |
  | Overshoot | 1.05 at most, and none above 400 px |
  | Stagger | 40 ms per item, 500 ms in total at most |

  Never use ease-in on UI. Never write a raw `ms` or `cubic-bezier` in a component file.
- **Animated properties:** only `transform`, `opacity`, `filter: blur()` and colour. Never `transition: all`. Never animate width, height, top, left, margin or padding.
- **Library ownership:**
  - GSAP: timelines, scroll, text, Flip, SVG drawing, gestures.
  - anime.js: character idle loops, cursor-following eyes (`createAnimatable`), grid-cell staggers (logo, forge rebuild).
  - CSS: hover, focus, tooltip, dropdown, skeleton.
  - React `ViewTransition`: route transitions.
  - No element is animated by two engines.
- **Reduced motion:** a designed second version, not "off". GSAP uses `gsap.matchMedia()` with `reduceMotion`, anime.js reads the same flag from `useReducedMotion()`, and Lenis is disabled. Fades stay and run at most 100 ms. Loops, parallax and long translates are replaced with static states.
- **Next.js 16:** read `web/node_modules/next/dist/docs/` before writing routing, metadata or client-boundary code (from `web/AGENTS.md`).
- **Hover:** effects only under `@media (hover: hover) and (pointer: fine)`.
- **Status colour:** always paired with text or shape, never the only signal.
- **Performance:**
  - The home route's first-load JS for the motion layer stays under 120 KB gzip.
  - SplitText, ScrambleText and DrawSVG are dynamically imported.
  - No WebGL.
- **Copy:**
  - Sentence case.
  - Buttons say what happens.
  - Errors name what failed, why, and what to do next.
  - No ALL-CAPS eyebrows.
  - No "01 / 02" numbering unless the content is a sequence.

## Review Focus

1. **Reduced motion and no JS.** A visitor with `prefers-reduced-motion: reduce`, or with JS blocked, sees every page fully rendered: no element is stuck at opacity 0 and no headline is half-split. Pinned in Task 2 (`motion-safe-initial-state.test.ts`) and Task 16 (Playwright reduced-motion pass).
2. **Route changes and cleanup.** Going back and forth between Home and Leaderboard 20 times leaves no extra ScrollTriggers, tickers or anime.js instances: `ScrollTrigger.getAll().length` returns to its baseline. Pinned in Task 2 (`motion-cleanup.test.tsx`) and Task 16.
3. **Odd bot names.** A name of 1 character, 40 characters, emoji, non-Latin script, or a deleted bot still gets a stable character and a name that doesn't overflow its slot. Pinned in Task 4 (`character.test.ts`) and Task 9 (long-name fixture).
4. **Theme switching mid-animation.** Changing the OS theme or the toggle while the arena replay plays repaints the canvas in the new ground colours without restarting. Pinned in Task 7 (`arena-theme.test.ts`).
5. **Stale or failed data in animated surfaces.** When the Supabase query fails, the leaderboard podium, the home stats counters and Flip re-ranks show the error state instead of animating zeros or an empty podium. Pinned in Task 8 and Task 9 (the error fixture renders `LoadBoundary` with no motion).

---

## 0. Direction (read before any task)

**Concept: "the board is the brand".** The logo is a 3x3 grid with four inked cells around an empty centre. Five cells take part in the mark (the four inked ones and the centre), and Papersseum has five players. Every motif comes from that grid:
- Cell-wipe page transitions.
- The 3x3 loader.
- Pixel bot characters.
- Hairline grid sections with crosshair marks at the intersections (from Vercel).
- Capture fills that spread cell by cell.

**Spend the expressive budget in four places and keep everything else quiet.** The four places are the home arena, the match viewer, the Bot Forge and the moments of winning or ranking up. Tables people scan every day (leaderboard rows, match lists) get Flip on re-rank and nothing else.

**Colour is a stage for five actors.** The UI is ink on paper. The five player colours appear only where a player is: on the board, on a character's accent cells, on a swatch, or on a winner moment. Primary buttons are ink. A player colour never means "primary".

**References and what we take from each:**
- **x.ai/bot:** the product shown doing its job inside a card. Here that's a live match in the hero.
- **Awwwards:** accent reserved for score and win semantics, large numerals for ranks.
- **Vercel:** hairline grid with crosshairs, and a pixel face as a second voice.
- **Supabase:** a cursor glow on bordered cells, used only on the docs cards.

**Signature moments:**

| Where | Moment | Engine |
|---|---|---|
| Home load | **Boot.** The logo's four cells scale out into the 120x120 grid, the arena circle draws, five characters drop onto their spawn points, the replay starts, and the headline reveals line by line behind a mask | GSAP timeline, SplitText, DrawSVG; anime.js for the character drop |
| Home scroll | **How a match works.** A pinned board scrubs through four beats: move, trail, close a loop (capture flood-fill), cut a trail (kill and boost) | GSAP ScrollTrigger scrub driving a scripted frame index |
| Leaderboard | **Podium** for the top 3 characters, rank numbers drawn large in pixels, Flip on re-rank, ScrambleText on rating changes | GSAP Flip and ScrambleText |
| Match viewer | Characters ride the snake heads. Death shows a glitch frame, a kill shows a slot-colour flash, and the winner gets a 1.2 s stage card | GSAP timeline; anime.js for the idle states |
| Bot Forge | Pick parts; the character dissolves and rebuilds cell by cell from the centre, and its eyes follow the cursor | anime.js grid stagger and `createAnimatable` |
| Route change | A 3x3 cell wipe in ink, 420 ms | React `ViewTransition` with CSS keyframes |

---

## Decisions made in this plan (each is reversible)

1. **A custom SVG pixel character generator instead of `bot-avatars` or DiceBear.**
   - **Why:** the free tier of `bot-avatars` can't take a player colour, and its accessories need Pro. DiceBear styles don't share our silhouette or grid language. A seeded 12x12 grid uses about 2 KB of code, needs no licence, and every cell is a target for anime.js and GSAP.
   - **Cost:** about 1.5 days of part design.
   - **What it gives up:** fur, shading and 3D. That's acceptable: the pixel look is the brand.
2. **CSS tokens plus CSS Modules, not Tailwind utilities.**
   - **Why:** the existing app and `learn.css` are plain CSS on the same tokens, and motion states are class-driven.
   - **Cost:** none new.
   - **What it gives up:** utility-class speed.
   - **Alternative:** move to Tailwind `@theme` later. The tokens map one to one.
3. **Lenis smooth scroll on marketing-style pages only:** `/`, `/docs/*` and `/learn/*`. Off on `/leaderboard`, `/matches`, `/me` and `/bots/*`, where native scroll is better for scanning and for `data-lenis-prevent` tables.
4. **Build on top of PR #18 (Pyodide replays).**
   - **Why:** it owns the match viewer, `/replay` and the board assets.
   - **How:** if #18 merges first, branch from `main`. If not, branch from `web/pyodide-replays`, rebase when it lands, and tell its author.
   - **#14 (Learn):** already merged, so the token names are locked.
5. **A manual theme toggle (system, light, dark) through `data-theme` on `<html>`.** System is the default, so today's behaviour is kept. Canvas themes read a CSS variable instead of `matchMedia`.

---

## File structure

Create (all under `web/`):

```
app/
  icon.svg                     logo mark, light/dark via prefers-color-scheme inside the SVG
  apple-icon.png               180x180 export of the mark
  opengraph-image.tsx          next/og card: mark + headline + board still
  docs/layout.tsx              docs shell: sidebar, TOC, Lenis on
  docs/page.tsx                docs hub: cards into each resource
  docs/[...slug]/page.tsx      renders repo markdown verbatim (COMPETITION.md, README.md sections)
  me/forge/page.tsx            Bot Forge (customiser)
  me/forge/actions.ts          server action: save appearance (blocked on infra ask A1)
  playground/[name]/page.tsx   dev-only variant playground (404 in production)
styles/
  tokens.css                   primitives + semantics + motion + z + space + radius
  base.css                     reset, type scale, focus ring, hairline grid utilities
  motion.css                   CSS micro-interaction recipes (transitions-dev), reduced-motion layer
lib/
  motion.ts                    token mirror for JS: dur (s and ms), eases, stagger
  gsap.ts                      'use client' plugin registration + CustomEase names
  anime.ts                     'use client' scope helper bound to reduced-motion
  reduced-motion.ts            useReducedMotion() hook
  theme.ts                     theme read/write, useThemeColors() for canvas
  character/genome.ts          BotGenome type, genomeFromSeed, parse/serialize
  character/parts.ts           pixel part library (head, eyes, antenna, mouth, pattern)
  character/compose.ts         genome -> 12x12 cell list
  docs/source.ts               reads repo markdown at build time, splits by heading
components/
  brand/logo-mark.tsx          animated 3x3 mark
  brand/cell-loader.tsx        3x3 loader
  motion/smooth-scroll.tsx     Lenis provider wired to gsap.ticker
  motion/reveal.tsx            SplitText mask reveal island
  motion/scramble-number.tsx   ScrambleText numeric change
  motion/flip-list.tsx         Flip wrapper for ranked lists
  character/bot-character.tsx  SVG renderer, states idle|working|win|dead|still
  character/character-idle.ts  anime.js idle + eye follow
  arena/arena-stage.tsx        canvas board + character overlay + fx layer
  arena/arena-story.tsx        pinned scroll "how a match works"
  arena/arena-fx.ts            capture flash, kill burst, winner card timelines
  ui/*.tsx + *.module.css      Button, Chip, Status, Stat, Cell (hairline grid cell), Table,
                               Skeleton, EmptyState, Toast, Drawer, Tabs, Tooltip, ThemeToggle
  shell/site-header.tsx        replaces components/site-header.tsx
  shell/site-footer.tsx        replaces components/site-footer.tsx
  shell/route-transition.tsx   ViewTransition cell wipe
  shell/paused-banner.tsx      "Matches are paused" (reads ask A2; hidden until then)
tests/ (colocated *.test.ts files, vitest)
e2e/pages.spec.ts              Playwright: every route x light/dark x reduced motion
```

Modify: `app/layout.tsx`, `app/globals.css` (it imports `tokens.css`, `base.css` and `motion.css`, and keeps the legacy class names as thin aliases until every page is migrated), every page under `app/`, `components/board-replay.tsx` (folded into `arena-stage`), `components/replay-viewer.tsx` from #18 (restyled, same props), `components/nav-links.tsx`, `lib/colors.ts` (adds OKLCH and ink variants, same hex values), `package.json`.

Do not touch: `lib/queries.ts` data shapes, `proxy.ts`, `auth/*`, `app/learn/**` content and logic (token inheritance only), `resources/**`, anything outside `web/`.

---

## Phase A: Foundations

### Task 1: Branch, dependencies, fonts, tokens, theme toggle

**Files:**
- Create: `web/styles/tokens.css`, `web/styles/base.css`, `web/lib/theme.ts`, `web/components/ui/theme-toggle.tsx`, `web/lib/theme.test.ts`
- Modify: `web/app/layout.tsx`, `web/app/globals.css`, `web/package.json`

**Interfaces:**
- Produces:
  - **CSS custom properties.** Every name below is a contract for later tasks:
    - Colour: `--bg --surface --text --muted --rule --rule-soft --up --down --ink --paper --slot-0..4 --slot-0..4-ghost`.
    - Motion: `--dur-instant --dur-fast --dur-moderate --dur-slow --dur-loop --ease-smooth --ease-swing --ease-move --press-scale`.
    - Space: `--space-1..10` (4 px base).
    - Radius: `--radius-1..3`.
    - Layers: `--z-base --z-raised --z-sticky --z-overlay --z-modal --z-popover`.
    - Fonts: `--font-display --font-pixel --mono`.
  - `type Theme = 'system' | 'light' | 'dark'`, `readTheme(): Theme`, `writeTheme(t: Theme): void`.

- [ ] **Step 1: Branch.**

```bash
cd D:/Coding/papersseum
git fetch origin
gh pr view 18 -R dhairya-pandya/papersseum --json state --jq .state
# MERGED -> git switch -c redesign/arena origin/main
# OPEN   -> git switch -c redesign/arena origin/web/pyodide-replays
```

Untracked `my_agent.py` and `web/specs/` stay untracked. Restore `web/AGENTS.md` only if the diff is just the auto-inserted `next dev` block: `git diff web/AGENTS.md`.

- [ ] **Step 2: Install.**

```bash
cd web && npm i gsap@^3.15.0 @gsap/react@^2.1.2 animejs@^4.5.0 lenis@^1.3.26 && npm i -D @playwright/test
```

- [ ] **Step 3: Check whether Geist Pixel exists.** `npm view geist exports --json | head -40`, then look for a pixel entry. If `geist/font/pixel` (or the equivalent) exists, `npm i geist` and use it as `--font-pixel`. If it doesn't, set `--font-pixel: var(--mono)` and note it in the PR. Do not substitute another pixel font without asking.

- [ ] **Step 4: Write `styles/tokens.css`.** Keep the existing hex values exactly.

```css
:root {
  color-scheme: light dark;
  --paper: #fafaf8; --ink: #111111;
  --bg: var(--paper); --surface: #ffffff; --text: var(--ink);
  --muted: #666666; --rule: #e4e4e0; --rule-soft: #efefeb;
  --up: #1f7a4d; --down: #b23b2a;
  --slot-0: #ff4d5e; --slot-1: #4d9dff; --slot-2: #35e07f; --slot-3: #ffd23f; --slot-4: #b36bff;
  --slot-0-ghost: color-mix(in oklch, var(--slot-0) 8%, transparent);
  --slot-1-ghost: color-mix(in oklch, var(--slot-1) 8%, transparent);
  --slot-2-ghost: color-mix(in oklch, var(--slot-2) 8%, transparent);
  --slot-3-ghost: color-mix(in oklch, var(--slot-3) 8%, transparent);
  --slot-4-ghost: color-mix(in oklch, var(--slot-4) 8%, transparent);
  --ground: #efefec; --head: #111111;
  --dur-instant: 70ms; --dur-fast: 140ms; --dur-moderate: 240ms; --dur-slow: 420ms; --dur-loop: 1.6s;
  --ease-smooth: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-swing: cubic-bezier(0.32, 0.72, 0, 1);
  --ease-move: cubic-bezier(0.77, 0, 0.175, 1);
  --press-scale: 0.96;
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-5: 20px;
  --space-6: 24px; --space-7: 32px; --space-8: 48px; --space-9: 64px; --space-10: 96px;
  --radius-1: 4px; --radius-2: 6px; --radius-3: 10px;
  --z-base: 0; --z-raised: 10; --z-sticky: 30; --z-overlay: 50; --z-modal: 60; --z-popover: 70;
  --hairline: 0 0 0 1px var(--rule);
  --font-display: var(--font-geist-sans), -apple-system, "Helvetica Neue", Arial, sans-serif;
}
:root[data-theme="dark"] {
  --paper: #121212; --ink: #e8e8e6; --surface: #181818;
  --muted: #9a9a9a; --rule: #2a2a2a; --rule-soft: #222222;
  --up: #5cc98f; --down: #ef7d6b; --ground: #1f1f1f; --head: #f5f5f5;
}
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    --paper: #121212; --ink: #e8e8e6; --surface: #181818;
    --muted: #9a9a9a; --rule: #2a2a2a; --rule-soft: #222222;
    --up: #5cc98f; --down: #ef7d6b; --ground: #1f1f1f; --head: #f5f5f5;
  }
}
```

- [ ] **Step 5: Write `styles/base.css`.**
  - **Type scale:**
    - Ratio 1.2 for app pages.
    - Display on marketing pages uses `clamp(2.5rem, 6vw + 1rem, 6rem)`, weight 600, tracking -0.04em, leading 0.95.
    - Body 15px/1.55, `font-variant-numeric: tabular-nums` on `.num`.
  - **Focus ring:** 2px `var(--ink)` with a 2px offset.
  - **`.grid-cell`:** `box-shadow: var(--hairline)`, plus `::before`/`::after` crosshair marks of 7px at the top-left and bottom-right corners, drawn in `var(--muted)`.
  - **`.ghost-type`:** 3 to 6% opacity, used behind the arena only.

- [ ] **Step 6: Write the failing test `lib/theme.test.ts`.**

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { readTheme, writeTheme } from './theme';

describe('theme', () => {
  beforeEach(() => { localStorage.clear(); document.documentElement.removeAttribute('data-theme'); });
  it('defaults to system and sets no attribute', () => {
    expect(readTheme()).toBe('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
  it('writes dark to storage and the html attribute', () => {
    writeTheme('dark');
    expect(readTheme()).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
  it('system removes the attribute', () => {
    writeTheme('light'); writeTheme('system');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
  it('ignores garbage in storage', () => {
    localStorage.setItem('theme', 'neon');
    expect(readTheme()).toBe('system');
  });
});
```

Run `npx vitest run lib/theme.test.ts`. It should fail with "Cannot find module './theme'". If vitest has no DOM yet, add `// @vitest-environment happy-dom` at the top and `npm i -D happy-dom`.

- [ ] **Step 7: Implement `lib/theme.ts`.**

```ts
export type Theme = 'system' | 'light' | 'dark';
const KEY = 'theme';
export function readTheme(): Theme {
  const v = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
  return v === 'light' || v === 'dark' ? v : 'system';
}
export function writeTheme(t: Theme): void {
  if (t === 'system') { localStorage.removeItem(KEY); delete document.documentElement.dataset.theme; }
  else { localStorage.setItem(KEY, t); document.documentElement.dataset.theme = t; }
  window.dispatchEvent(new Event('themechange'));
}
export const THEME_BOOT = `try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`;
```

Run the test. It should pass.

- [ ] **Step 8: Wire up the layout.**
  - Add `<script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />` as the first child of `<head>` to prevent a flash.
  - Add `suppressHydrationWarning` on `<html>`.
  - Import `styles/tokens.css`, `base.css` and `motion.css` from `globals.css` above the existing rules.
  - Add a `ThemeToggle`: a 3-segment control (system, light, dark) with `aria-pressed`, sitting in the footer.

- [ ] **Step 9: Verify.** Run `npm run typecheck && npm run lint && npx vitest run`, then `npm run dev`. Load `/` and `/learn`, toggle each theme, and take one screenshot per theme. `/learn` must look the same as before apart from the theme.

- [ ] **Step 10: Commit** with the message `feat(web): tokens, fonts and manual theme toggle`.

### Task 2: Motion runtime

**Files:**
- Create: `web/lib/motion.ts`, `web/lib/gsap.ts`, `web/lib/anime.ts`, `web/lib/reduced-motion.ts`, `web/components/motion/smooth-scroll.tsx`, `web/components/motion/reveal.tsx`, `web/styles/motion.css`, `web/lib/motion.test.ts`, `web/components/motion/motion-cleanup.test.tsx`, `web/styles/motion-safe-initial-state.test.ts`

**Interfaces:**
- Consumes: the CSS tokens from Task 1.
- Produces:
  - `dur` and `durMs`: `{ instant, fast, moderate, slow, loop }`, in seconds and milliseconds.
  - `ease`: `{ smooth, swing, move }` as CSS strings.
  - `gsapEase`: the names `'smooth' | 'swing' | 'move'`, registered through CustomEase.
  - `STAGGER = 0.04`, `STAGGER_MAX = 0.5`, `staggerFor(n)`.
  - `useReducedMotion(): boolean`.
  - `useAnimeScope(root, setup)`.
  - `<SmoothScroll>`.
  - `<Reveal as="h1" lines>`.
  - The CSS attribute `[data-reveal]`, hidden only while `html.js` is set and `prefers-reduced-motion: no-preference` holds.

- [ ] **Step 1: Write the failing test `lib/motion.test.ts`.**

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dur, durMs, ease, staggerFor, STAGGER } from './motion';

const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const cssVal = (name: string) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))![1].trim();

describe('motion tokens', () => {
  it('JS durations mirror CSS', () => {
    expect(`${durMs.instant}ms`).toBe(cssVal('dur-instant'));
    expect(`${durMs.fast}ms`).toBe(cssVal('dur-fast'));
    expect(`${durMs.moderate}ms`).toBe(cssVal('dur-moderate'));
    expect(`${durMs.slow}ms`).toBe(cssVal('dur-slow'));
    expect(dur.slow).toBeCloseTo(0.42);
  });
  it('JS eases mirror CSS', () => {
    expect(ease.smooth).toBe(cssVal('ease-smooth'));
    expect(ease.swing).toBe(cssVal('ease-swing'));
    expect(ease.move).toBe(cssVal('ease-move'));
  });
  it('stagger never exceeds 500ms total', () => {
    expect(staggerFor(5)).toBe(STAGGER);
    expect(staggerFor(100) * 99).toBeLessThanOrEqual(0.5 + 1e-9);
  });
});
```

Run it. It should fail because the module is missing.

- [ ] **Step 2: Implement `lib/motion.ts`.**

```ts
export const durMs = { instant: 70, fast: 140, moderate: 240, slow: 420, loop: 1600 } as const;
export const dur = Object.fromEntries(Object.entries(durMs).map(([k, v]) => [k, v / 1000])) as { [K in keyof typeof durMs]: number };
export const ease = {
  smooth: 'cubic-bezier(0.23, 1, 0.32, 1)',
  swing: 'cubic-bezier(0.32, 0.72, 0, 1)',
  move: 'cubic-bezier(0.77, 0, 0.175, 1)',
} as const;
export const bezier = { smooth: '0.23,1,0.32,1', swing: '0.32,0.72,0,1', move: '0.77,0,0.175,1' } as const;
export const STAGGER = 0.04;
export const STAGGER_MAX = 0.5;
export const staggerFor = (n: number) => (n <= 1 ? STAGGER : Math.min(STAGGER, STAGGER_MAX / (n - 1)));
export const stage = { short: 0.8, long: 2.0 } as const;
```

Run the test. It should pass.

- [ ] **Step 3: Write `lib/gsap.ts`.** It's the only file that registers plugins, and it's only imported by client components.

```ts
'use client';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Flip } from 'gsap/Flip';
import { CustomEase } from 'gsap/CustomEase';
import { bezier, dur } from './motion';

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, CustomEase);
CustomEase.create('smooth', bezier.smooth);
CustomEase.create('swing', bezier.swing);
CustomEase.create('move', bezier.move);
gsap.defaults({ duration: dur.moderate, ease: 'smooth' });

export const loadSplitText = () => import('gsap/SplitText').then((m) => { gsap.registerPlugin(m.SplitText); return m.SplitText; });
export const loadScramble = () => import('gsap/ScrambleTextPlugin').then((m) => { gsap.registerPlugin(m.ScrambleTextPlugin); return m.ScrambleTextPlugin; });
export const loadDrawSVG = () => import('gsap/DrawSVGPlugin').then((m) => { gsap.registerPlugin(m.DrawSVGPlugin); return m.DrawSVGPlugin; });
export const REDUCE = '(prefers-reduced-motion: reduce)';
export { gsap, useGSAP, ScrollTrigger, Flip };
```

- [ ] **Step 4: Write `lib/reduced-motion.ts` and `lib/anime.ts`.**

```ts
// reduced-motion.ts
'use client';
import { useSyncExternalStore } from 'react';
const q = '(prefers-reduced-motion: reduce)';
const sub = (cb: () => void) => { const m = matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); };
export const useReducedMotion = () => useSyncExternalStore(sub, () => matchMedia(q).matches, () => true);
```

```ts
// anime.ts
'use client';
import { useEffect, type RefObject } from 'react';
import { createScope, type Scope } from 'animejs';
import { useReducedMotion } from './reduced-motion';
export function useAnimeScope(root: RefObject<HTMLElement | SVGElement | null>, setup: (s: Scope, reduced: boolean) => void, deps: unknown[] = []) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!root.current) return;
    const scope = createScope({ root: root.current }).add((s) => setup(s, reduced));
    return () => scope.revert();
  }, [reduced, ...deps]);
}
```

The server snapshot returns `true` (reduced), so the server never renders a pre-animation state. Check `createScope().add` against the anime.js v4 docs through Context7 before you commit.

- [ ] **Step 5: Write `styles/motion.css`.**
  - The initial-hidden rule only applies when JS is on and motion is allowed:

    ```css
    @media (prefers-reduced-motion: no-preference) { html.js [data-reveal] { opacity: 0; } }
    ```

  - The layout adds `html.js` through the boot script.
  - Include the transitions-dev recipes, mapped to our tokens: dropdown, tooltip, tabs indicator, skeleton pulse, number pop-in, press scale, accordion.
  - Add a reduced-motion layer that keeps the opacity transitions and caps durations at `var(--dur-instant)`.

- [ ] **Step 6: Write the failing test `styles/motion-safe-initial-state.test.ts`.**
  - Parse `motion.css` and `base.css` with a regex.
  - Assert that every selector which sets `opacity: 0` or a `transform` as an initial state is nested inside `@media (prefers-reduced-motion: no-preference)` and starts with `html.js`.
  - Assert there's no `transition: all` anywhere in `styles/` or `components/`. Use a glob over `**/*.css`.

  Run it. It should fail until Step 5 is correct. Fix it, and it should pass.

- [ ] **Step 7: Write `components/motion/smooth-scroll.tsx`.** Lenis is driven by the GSAP ticker. It's disabled under reduced motion and on routes outside the allowlist.

```tsx
'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { useReducedMotion } from '@/lib/reduced-motion';
export function SmoothScroll() {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const lenis = new Lenis({ autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(tick); lenis.destroy(); };
  }, [reduced]);
  return null;
}
```

  Mount it in `app/page.tsx`, `app/docs/layout.tsx` and `app/learn/layout.tsx` only.

- [ ] **Step 8: Write `components/motion/reveal.tsx`.**
  - It lazy-loads SplitText and runs `SplitText.create(el, { type: 'lines', mask: 'lines', autoSplit: true, onSplit(self) { return gsap.from(self.lines, { yPercent: 110, stagger: staggerFor(self.lines.length), duration: dur.slow, ease: 'smooth' }) } })` inside `gsap.matchMedia()` with the `(prefers-reduced-motion: no-preference)` branch.
  - The reduced branch only sets `opacity: 1`.
  - It waits for `document.fonts.ready` before splitting.

- [ ] **Step 9: Write the failing test `components/motion/motion-cleanup.test.tsx`.**
  - Render a component that uses `useGSAP` with a ScrollTrigger and `useAnimeScope` with a looping `animate`.
  - Unmount it.
  - Assert that `ScrollTrigger.getAll().length === 0` and that the anime.js target has no inline `transform` left.

  Run it. It should pass once the cleanup in Steps 4 and 8 is correct.

- [ ] **Step 10: Run** `npm run typecheck && npm run lint && npx vitest run`.

- [ ] **Step 11: Commit** with the message `feat(web): motion runtime (gsap, anime.js, lenis, reduced motion)`.

### Task 3: Brand mark, favicon, social card

**Files:**
- Create: `web/app/icon.svg`, `web/app/apple-icon.png`, `web/app/opengraph-image.tsx`, `web/components/brand/logo-mark.tsx`, `web/components/brand/logo-mark.module.css`, `web/components/brand/cell-loader.tsx`
- Delete: `web/app/favicon.ico`. Replace it with an `.ico` generated from the mark, so old browsers still get an icon.

**Interfaces:**
- Produces:
  - `<LogoMark size={number} animate?: 'boot' | 'hover' | 'none' />`. It renders an SVG with `viewBox="0 0 3 3"` and five `<rect data-cell="n|w|e|s|c">` elements. The `c` cell (the centre) is transparent at rest.
  - `<CellLoader label: string />`, a 3x3 loader with `role="status"`.

- [ ] **Step 1: Write `app/icon.svg`.** The mark exactly as supplied, inverting in dark mode:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 3" shape-rendering="crispEdges">
  <style>rect{fill:#111}@media (prefers-color-scheme:dark){rect{fill:#e8e8e6}}</style>
  <rect x="1" y="0" width="1" height="1"/><rect x="0" y="1" width="1" height="1"/>
  <rect x="2" y="1" width="1" height="1"/><rect x="1" y="2" width="1" height="1"/>
</svg>
```

- [ ] **Step 2: Export the raster icons.**
  - `apple-icon.png`: 180x180, ink on paper, 24px padding.
  - `favicon.ico`: 16/32/48. Use a one-off script with `sharp` run through `npx`; don't add it as a dependency.
  - Check `/icon.svg`, `/apple-icon.png` and `/favicon.ico` all return 200.

- [ ] **Step 3: Build `LogoMark`.**
  - `animate="hover"`, on fine pointers only: the four cells take the slot colours 0 to 3 in clockwise order and the centre lights in slot 4, using an anime.js stagger of 40 ms. On leave they return to ink. Total time is at most 400 ms.
  - `animate="boot"` exposes a `ref` so the Home timeline (Task 8) can take over the cells.
  - Reduced motion: no colour cycling; the hover only changes opacity to 0.7.
  - The mark has `aria-hidden`; the wordmark "Papersseum" next to it carries the name.

- [ ] **Step 4: Build `CellLoader`.** The 3x3 cells light in a spiral order on a `--dur-loop` cycle in pure CSS (`steps()` keyframes on opacity). Use it wherever a spinner would go. Reduced motion: a static mark plus the text label.

- [ ] **Step 5: Build `opengraph-image.tsx`** (`next/og`, 1200x630).
  - Contents: the mark at 120px, "Write a bot. Take the board." in Geist 600, and a static board still.
  - The board still is `board-dark.svg`, embedded as a data URL. If `next/og` can't rasterise the SVG, use 5 coloured territories drawn as divs instead.
  - Check: `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:3005/opengraph-image` returns 200.

- [ ] **Step 6: Set metadata in `app/layout.tsx`.**
  - `metadataBase` from `process.env.NEXT_PUBLIC_SITE_URL`, falling back to `http://localhost:3000`.
  - `openGraph` and `twitter` set to `summary_large_image`.
  - `themeColor` from the media query: `#fafaf8` for light and `#121212` for dark.

- [ ] **Step 7: Verify.** Load `/` in light and dark, then take one cropped screenshot each of the header mark and of the tab favicon.

- [ ] **Step 8: Commit** with the message `feat(web): grid logo mark, icons and social card`.

### Task 4: Character system (generator plus renderer)

**Files:**
- Create: `web/lib/character/genome.ts`, `web/lib/character/parts.ts`, `web/lib/character/compose.ts`, `web/lib/character/character.test.ts`, `web/components/character/bot-character.tsx`, `web/components/character/character-idle.ts`, `web/components/character/bot-character.module.css`

**Interfaces:**
- Produces:

```ts
export type BotGenome = {
  v: 1;
  head: 0 | 1 | 2 | 3 | 4 | 5;     // square, round, tall, wide, notched, dome
  eyes: 0 | 1 | 2 | 3 | 4 | 5;     // dots, visor, cyclops, wide, sleepy, cross
  antenna: 0 | 1 | 2 | 3 | 4;      // none, stalk, twin, dish, spike
  mouth: 0 | 1 | 2 | 3;            // none, line, grille, grin
  pattern: 0 | 1 | 2 | 3;          // solid, stripe, checker, plus
  signature: 0 | 1 | 2 | 3 | 4;    // preferred slot colour for profile pages
};
export function genomeFromSeed(seed: string): BotGenome;
export function parseGenome(json: unknown): BotGenome | null;   // validates ranges, null on bad input
export function serializeGenome(g: BotGenome): string;
export type Cell = { x: number; y: number; part: 'body' | 'eye' | 'antenna' | 'mouth' | 'accent' };
export function compose(g: BotGenome): Cell[];                   // 12x12, x in 0..11, mirrored
export type CharacterState = 'idle' | 'working' | 'win' | 'dead' | 'still';
// <BotCharacter genome={BotGenome} size={number} accent={string /* css colour */} state={CharacterState} label={string} />
```

- [ ] **Step 1: Write the failing test `character.test.ts`.**

```ts
import { describe, it, expect } from 'vitest';
import { genomeFromSeed, parseGenome, serializeGenome, compose } from './genome';
import { compose as composeCells } from './compose';

const names = ['a', 'snake_eater', 'Ω-bot', '🤖🤖', 'x'.repeat(40), 'house_hunter', 'house_random', ''];

describe('character genome', () => {
  it('is deterministic per seed', () => {
    for (const n of names) expect(genomeFromSeed(n)).toEqual(genomeFromSeed(n));
  });
  it('spreads across 200 seeds (at least 150 distinct silhouettes)', () => {
    const set = new Set(Array.from({ length: 200 }, (_, i) => serializeGenome(genomeFromSeed(`bot${i}`))));
    expect(set.size).toBeGreaterThanOrEqual(150);
  });
  it('round-trips and rejects out-of-range input', () => {
    const g = genomeFromSeed('roundtrip');
    expect(parseGenome(JSON.parse(serializeGenome(g)))).toEqual(g);
    expect(parseGenome({ ...g, head: 9 })).toBeNull();
    expect(parseGenome('nope')).toBeNull();
    expect(parseGenome(null)).toBeNull();
  });
  it('composes a mirrored 12x12 figure with eyes', () => {
    const cells = composeCells(genomeFromSeed('mirror'));
    for (const c of cells) {
      expect(c.x).toBeGreaterThanOrEqual(0); expect(c.x).toBeLessThan(12);
      expect(c.y).toBeGreaterThanOrEqual(0); expect(c.y).toBeLessThan(12);
      expect(cells.some((d) => d.x === 11 - c.x && d.y === c.y)).toBe(true);
    }
    expect(cells.some((c) => c.part === 'eye')).toBe(true);
  });
});
```

Run it. It should fail because the modules are missing.

- [ ] **Step 2: Implement `genome.ts`.**
  - Hash the seed with FNV-1a 32-bit over the UTF-16 code units, so emoji and non-Latin scripts are stable.
  - Feed the hash to a mulberry32 RNG.
  - Draw each field with `Math.floor(rng() * count)`.
  - `parseGenome` checks `v === 1` and that every field is an integer within range.
  - The empty string is a valid seed. Deleted bots use the seed `'deleted'`.

- [ ] **Step 3: Implement `parts.ts` and `compose.ts`.**
  - Each part is a list of `[x, y]` cells for the left half (x 0 to 5), and `compose` mirrors them to x 11 to 0.
  - Heads occupy rows 3 to 11, antennas rows 0 to 2, and eyes and mouth sit inside the head.
  - The pattern marks some body cells as `accent`.
  - Draw the parts on paper first. Every combination has to stay readable as a distinct silhouette at 24px. Check this in the playground (Step 6), not by eye in code.

  Run the tests. They should pass.

- [ ] **Step 4: Build `BotCharacter`.**
  - An SVG with `viewBox="0 0 12 12"` and `shape-rendering="crispEdges"`.
  - One `<rect>` per cell, carrying `data-part`.
  - Body cells use `var(--text)`, accent cells use the `accent` prop, and eyes use `var(--bg)` on top of the body.
  - `role="img"` and `aria-label={label}`.
  - Size comes from the `size` prop. The SVG has `overflow: visible`, so the hop isn't clipped.

- [ ] **Step 5: Build `character-idle.ts`** (anime.js, through `useAnimeScope`).
  - **idle:** a blink every 3 to 5 s (eye cells `scaleY` 1, 0.1, 1 over 140 ms) and an antenna wiggle of ±1 cell, with a seeded phase so a roster doesn't move in sync.
  - **working:** a 2-cell hop on `--dur-loop` with ease `out(3)`.
  - **win:** 3 hops, then the accent cells flash through all five slot colours with a 40 ms stagger from the centre, using `stagger(40, { grid: [12, 12], from: 'center' })`.
  - **dead:** the cells drop with a random y and 0.3 opacity over 420 ms, then hold.
  - **still:** nothing.
  - Eye-follow (opt-in prop `lookAt`): the eye cells move at most 0.5 cell toward the pointer, through `createAnimatable` with a 240 ms ease.
  - Reduced motion: every state renders its still pose. `dead` is 0.3 opacity with no drop. `win` shows the accent in the winner's colour with no flashing.

- [ ] **Step 6: Build the dev playground page `app/playground/[name]/page.tsx`.**
  - It returns `notFound()` when `process.env.NODE_ENV === 'production'`.
  - The `characters` entry renders 60 seeds at 24, 48 and 96 px in both themes, plus each state.
  - Review it with the user before the parts are final. This is the "go wide, then narrow" step.

- [ ] **Step 7: Verify and commit.** One screenshot of the playground grid per theme. Commit with the message `feat(web): seeded pixel bot characters`.

### Task 5: UI primitives

**Files:**
- Create: under `web/components/ui/`: `button.tsx`, `chip.tsx`, `status.tsx`, `stat.tsx`, `cell.tsx`, `table.tsx`, `skeleton.tsx`, `empty-state.tsx`, `toast.tsx`, `drawer.tsx`, `tabs.tsx`, `tooltip.tsx`, each with a `.module.css`, plus `ui.test.tsx`

**Interfaces:**
- Produces:
  - `<Button variant="ink|ghost|link" pending? />`. When pending it keeps its width (stacked label) and uses `aria-disabled`.
  - `<Status tone="live|waiting|done|failed|paused" label />`. The dot comes with text; `live` pulses on `--dur-loop`.
  - `<Stat label value delta? />`.
  - `<Cell crosshair? glow? />`, the hairline grid cell. `glow` adds a cursor radial on fine pointers through a `--mx/--my` CSS variable set by `gsap.quickTo`.
  - `<Table>`. Numeric columns get `.num`.
  - `<Skeleton rows />`, static ruled rows, matching today's `Placeholder`.
  - `<EmptyState art? title body action secondary? />`.
  - `<Toast>`.
  - `<Drawer side="right">`. Enter uses swing, the exit retraces to the right, and the backdrop fades faster than the panel.
  - `<Tabs>`, with a sliding indicator.
  - `<Tooltip>`, with `pointer-events: none`.

- [ ] **Step 1: Write the failing test `ui.test.tsx`.**
  - A pending Button has `aria-disabled="true"` and keeps focus after a re-render.
  - Status renders its text label for every tone.
  - The Drawer closes on Escape and returns focus to its trigger.
  - EmptyState renders exactly one primary action.

  Run it. It should fail.

- [ ] **Step 2: Implement each primitive.**
  - CSS only, apart from Drawer (a focus trap with `inert` on the background), Toast (an `aria-live="polite"` region) and the `Cell` glow (a GSAP `quickTo` island).
  - Recipes come from `transitions-dev`, mapped onto the tokens.
  - No raw `ms` or `cubic-bezier` values.

  Run the tests. They should pass.

- [ ] **Step 3: Add a playground entry `ui`** that shows every primitive in every state, in both themes. Take one screenshot per theme.

- [ ] **Step 4: Commit** with the message `feat(web): ui primitives on tokens`.

---

## Phase B: Shell and arena

### Task 6: Site shell (header, nav, footer, route transition, paused banner)

**Files:**
- Create: `web/components/shell/site-header.tsx`, `site-footer.tsx`, `route-transition.tsx`, `paused-banner.tsx` and their module CSS
- Modify: `web/app/layout.tsx`, `web/components/nav-links.tsx`
- Delete: the old `components/site-header.tsx` and `site-footer.tsx`, once the new ones are in place.

**Interfaces:**
- Consumes: `LogoMark`, `ThemeToggle`, `Tabs`-style indicator CSS.
- Produces:
  - **Nav items, in order:** Arena (`/`), Leaderboard, Matches, Docs (`/docs`), Learn (`/learn`), then "Your bot" (`/me`) or "Sign in".
  - **`RouteTransition`**, which wraps `{children}` in `<ViewTransition default="none" enter="cell-wipe" exit="cell-wipe">`. Verify the API in `node_modules/next/dist/docs/` first.

- [ ] **Step 1: Check the view transition API.** Grep `web/node_modules/next/dist/docs` for `ViewTransition` and `viewTransition`, and record whether an `experimental` flag is needed in Next 16.4. Configure it only if the docs say so.

- [ ] **Step 2: Build the header.**
  - Wordmark: the mark plus "Papersseum" in Geist 600.
  - Nav: a sliding underline indicator, CSS transform with `--dur-moderate` swing, `aria-current` from `usePathname`.
  - Sticky at `--z-sticky`, with a hairline bottom border that appears after 8px of scroll (a ScrollTrigger toggling a class).
  - Mobile: a menu button opens the Drawer. Breakpoint is 640px.

- [ ] **Step 3: Build the route transition.**
  - A 3x3 ink cell grid scales in from the clicked side, then out, using CSS `@keyframes` on `::view-transition-old/new` with `--dur-slow` and `--ease-move`. The cells are 9 absolutely positioned pseudo-elements on an overlay.
  - Reduced motion: a 70 ms crossfade.
  - Browsers without view transitions: an instant swap.

- [ ] **Step 4: Build the footer.** Theme toggle, GitHub, the PyPI package, Docs, and a link to `COMPETITION.md` on GitHub.

- [ ] **Step 5: Build the paused banner.**
  - A component taking `{ lastSeen: string | null }`. It shows "Matches are paused. Uploads still work; they will be checked when matches resume." when `lastSeen` is more than 5 minutes old.
  - Until ask A2 is delivered, it renders nothing and the layout doesn't mount it.
  - Write its test now: it shows at 6 minutes, stays hidden at 4 minutes and on `null`.

- [ ] **Step 6: Verify and commit.**
  - Load every existing route. There are no console errors and the network log has no non-200 responses apart from the expected 307 on `/me`.
  - Navigate between Home and Leaderboard 20 times, then check `ScrollTrigger.getAll().length` in the console.
  - Take one screenshot of the header per theme.
  - Commit with the message `feat(web): new shell, nav and route transitions`.

### Task 7: Arena stage (the shared renderer)

**Files:**
- Create: `web/components/arena/arena-stage.tsx`, `arena-stage.module.css`, `arena-fx.ts`, `arena-theme.test.ts`, `web/lib/arena/heads.ts`, `web/lib/arena/heads.test.ts`
- Modify: `web/components/board-replay.tsx`, which becomes a thin wrapper around `ArenaStage` with `mode="loop"`. Also modify `components/replay-viewer.tsx` (from #18) so it renders through `ArenaStage` with `mode="controlled"` and keeps its public props.

**Interfaces:**
- Consumes:
  - `decodeReplay` from `lib/replay-format.ts`. Its frame format is PSRP v1: the cell byte's low nibble is the owner, the high nibble is the trail, 15 means none, and `OUTSIDE` is `0xfe`.
  - `PLAYER_COLORS` from `lib/colors.ts`.
  - The `--ground` and `--head` CSS variables.
  - `BotCharacter`.
- Produces:

```ts
type ArenaSeat = { slot: 0 | 1 | 2 | 3 | 4; name: string; genome: BotGenome };
type ArenaEvent = { frame: number; kind: 'kill' | 'death' | 'capture'; slot: number; by?: number };
// <ArenaStage src={string | ArrayBuffer} seats={ArenaSeat[]} mode="loop" | "controlled" | "scripted"
//   frame?={number} onFrame?={(f:number)=>void} showCharacters?={boolean} />
export function headsAt(replay: DecodedReplay, frame: number): ({ row: number; col: number } | null)[];
export function eventsFrom(replay: DecodedReplay): ArenaEvent[];   // derived: head disappears = death; territory jump >= 20 cells = capture
```

- [ ] **Step 1: Write the failing test `heads.test.ts`.** Build a tiny 2-player 10x10 replay buffer by hand with the PSRP v1 layout from `research/repo-audit.md` section 4, then assert:
  - `headsAt` returns both heads at frame 0.
  - It returns `null` for a seat whose head isn't on the board at frame 2.
  - `eventsFrom` reports one `death` at frame 2.

  Run it. It should fail.

- [ ] **Step 2: Implement `lib/arena/heads.ts`** by reading the existing per-frame head block. Run the test. It should pass.

- [ ] **Step 3: Write the failing test `arena-theme.test.ts`.**
  - `buildColorTable(readGround())` returns the dark ground after `writeTheme('dark')`, without a re-mount.
  - The test dispatches `themechange` and checks that the stage's `onThemeChange` callback rebuilds the table.

  Run it. It should fail.

- [ ] **Step 4: Implement `ArenaStage`.**
  - **Layers:**
    1. The board canvas: the existing ImageData painter, stepping at 10/s, with a 3 s hold, an offscreen pause and a hidden-tab pause.
    2. An absolutely positioned SVG overlay sized to the board, with one `BotCharacter` per seat at its head position (`translate` in board units, a 12-cell character scaled to 6 board cells). The characters follow heads through `gsap.quickTo` x/y over `--dur-instant`.
    3. An fx layer of a canvas or SVG for kills, captures and the winner.
  - **Theme:** read `--ground` and `--head` through `getComputedStyle`, and listen for `themechange` and the `prefers-color-scheme` change.
  - **Reduced motion:** a static final frame plus a Play button. Characters render `still`.

- [ ] **Step 5: Implement `arena-fx.ts`.**
  - **Kill:** a ring in the killer's slot colour expanding from the victim's head, 240 ms, `--ease-smooth`, plus the killer's character playing `win` once.
  - **Capture:** the newly owned cells flash at 100% of the slot colour, then settle to territory over 420 ms.
  - **Winner card:** a 1.2 s stage timeline. The winner's character scales up in the centre and a name plate draws in with DrawSVG.
  - Every effect is a function returning a GSAP timeline, so the controlled viewer can `seek` or `kill` it.

- [ ] **Step 6: Swap the internals of `board-replay.tsx` and `replay-viewer.tsx` over to `ArenaStage`.**
  - Their existing tests in `lib/replay-format.test.ts` and #18's tests must still pass unchanged. Run `npx vitest run`.
  - If #18 isn't merged yet, do this step after rebasing.

- [ ] **Step 7: Verify and commit.**
  - Load `/` and one `/matches/[id]` with a finished match.
  - Take one screenshot of the board per theme, and one with reduced motion emulated.
  - Check that the FPS doesn't drop below 55 in a 10 s performance trace on the home page.
  - Commit with the message `feat(web): shared arena stage with character overlay and fx`.

---

## Phase C: Pages

Each page task follows the same verification closer: load the route, read the console and network, take one cropped screenshot per theme and one with reduced motion, and walk the states row of `05-state-matrix.md` for that screen, saying what was built and what was skipped.

### Task 8: Home (`/`)

**Files:**
- Modify: `web/app/page.tsx`
- Create: `web/app/home.module.css`, `web/components/home/boot.tsx`, `web/components/arena/arena-story.tsx`, `web/components/arena/story-script.ts`, `web/components/arena/story-script.test.ts`, `web/components/motion/scramble-number.tsx`

**Interfaces:**
- Consumes: `ArenaStage`, `LogoMark` (boot ref), `Reveal`, `Stat`, `Cell`, `BotCharacter`, `staggerFor`, and the existing `queries.ts` home loaders inside the existing Suspense and `LoadBoundary` structure.
- Produces:
  - `storyFrames(beat: 0 | 1 | 2 | 3, t: number): Uint8Array`, a deterministic scripted 40x40 mini board for the scroll story.
  - `<ScrambleNumber value from? />`.

**Layout, top to bottom:**
1. **Hero (full viewport).**
   - Left: the headline "Write a bot. Take the board.", kept as today's copy, revealed with Reveal lines; a lede; actions "Read the docs" (ink) and "Enter the season" (ghost); and a live line "Next round in 06:12" with ScrambleNumber on each minute tick.
   - Right: a large `ArenaStage mode="loop"` with characters.
   - Behind: ghost type "PAPERSSEUM" at 4% opacity with one slow drift loop of 20 s, which is the only ambient loop in the scene.
2. **How a match works.**
   - Pinned at 300vh. A scripted board scrubs through four beats, with one caption per beat on the left:
     1. "Steer: straight, left or right, ten times a second."
     2. "Leave your land and you draw a trail."
     3. "Close the loop to claim everything inside."
     4. "Cross a rival's trail to knock them out."
   - The caption wording is new presentation copy summarising `COMPETITION.md` section 2. Run it through unslop and have the user approve it.
3. **The ladder right now.** Top 5 as a strip of characters with ranks in pixel numerals, then a link to the full leaderboard. The stats (bots, matches today, top rating) count up once on enter.
4. **Latest matches.** Six cards in a hairline grid. Each shows the five seats as small characters with their place, and hovering on a fine pointer plays a 2 s mini replay. Cards enter with `ScrollTrigger.batch`, staggered.
5. **Build your first bot.** The three CLI lines (`pip install papersseum`, `papersseum new`, `papersseum play my_agent.py`) in a code cell with a copy button, plus a link to Docs.

- [ ] **Step 1: Write the failing test `story-script.test.ts`.**
  - `storyFrames(b, t)` is deterministic.
  - Beat 2 at `t = 1` has more owned cells than at `t = 0`.
  - Beat 3 at `t = 1` has no head for the victim slot.

  Run it. It should fail.

- [ ] **Step 2: Implement `story-script.ts`.** Script by hand one red player and one blue player on a 40x40 board, using a tiny flood fill for the capture beat. Run the test. It should pass.

- [ ] **Step 3: Build `arena-story.tsx`.**
  - ScrollTrigger on the timeline: `pin` on the wrapper, `scrub: 1`, and `snap` to the 4 beats. The `onUpdate` callback computes the beat and `t`, then paints the board.
  - Captions cross-fade with a `y: 12` move.
  - Reduced motion: no pin. Four static frames stack with their captions.

- [ ] **Step 4: Build `boot.tsx`.** The home load timeline, about 1.6 s in total, starting with a 0.15 s offset:
  1. The logo cells grow into the board frame (Flip from the header mark to the stage frame).
  2. The arena circle draws (DrawSVG on a ring overlay, 0.6 s, `smooth`).
  3. The five characters drop in with an anime.js stagger of 60 ms and a `from: 'random'` seeded order.
  4. The replay starts.
  5. The headline Reveal fires at the 0.2 s label.

  It plays once per session (a `sessionStorage` flag). On later visits it shows the end state immediately. Reduced motion: the end state only.

- [ ] **Step 5: Build the sections** (ladder strip, latest matches, CLI cell) inside the existing Suspense and `LoadBoundary` boundaries.
  - On query error, show "Couldn't load the ladder." plus Try again. No counters animate from zero on error. This pins Review Focus item 5.
  - Empty states:
    - No matches: "First round starts at 14:45 IST", with the time from `next-round`.
    - No bots: "Be the first on the ladder" with the CTA.

- [ ] **Step 6: Verify** using the closer above. Also run a Lighthouse audit on `/`: performance at least 85 on desktop and CLS under 0.05. Run `npm run build` and record the first-load JS for `/`.

- [ ] **Step 7: Commit** with the message `feat(web): arena home with boot sequence and match story`.

### Task 9: Leaderboard (`/leaderboard`)

**Files:**
- Modify: `web/app/leaderboard/page.tsx`, `web/components/leaderboard-table.tsx`
- Create: `web/components/leaderboard/podium.tsx`, `web/components/motion/flip-list.tsx`, `web/components/leaderboard/leaderboard.test.tsx`

**Interfaces:**
- Consumes: the existing leaderboard query rows (unchanged shape), `BotCharacter`, `genomeFromSeed(bot.name)` (or the stored genome once A1 lands), `ScrambleNumber`.
- Produces: `<FlipList keyFn items render />`, which records `Flip.getState` before an items change and runs `Flip.from` with `absolute`, `--dur-slow`, `smooth` and `staggerFor(n)` capped to the first 20 rows.

**Layout:**
- **Podium:**
  - Places 1, 2 and 3 as characters at 96px on stepped plinths (hairline cells).
  - Ranks in pixel numerals, and ratings in Geist Mono that scramble on change.
  - First place plays `win` once when the podium enters.
- **Table:**
  - Columns: rank, character (24px, `still`) plus name, rating, games, and the change since yesterday.
  - House bots get a "house" chip. Zero-game bots show "Not rated yet" instead of a number.
- **Updates:** the page polls every 30 s (as in the constraints doc) and re-ranks through FlipList. A freshness stamp reads "Updated 12 s ago".
- **Navigation:** clicking a row opens the bot profile. The character morphs through `<ViewTransition name={'bot-' + id} share="morph">`.

- [ ] **Step 1: Write the failing test `leaderboard.test.tsx`.**
  - A 40-character name truncates with a `title` attribute.
  - A zero-game row renders "Not rated yet".
  - The error fixture renders the `LoadBoundary` message and no podium.
  - With 2 bots, the podium renders 2 plinths and an empty third plinth reading "Open spot".

  Run it. It should fail.

- [ ] **Step 2: Implement the podium, FlipList and the table restyle.** Run the test. It should pass.

- [ ] **Step 3: Add the poll.** A `router.refresh()` client island every 30 s, paused when the tab is hidden. The FlipList key is the bot id.

- [ ] **Step 4: Verify** using the closer. Also trigger a re-rank by editing the fixture and confirm the Flip runs with no layout jump.

- [ ] **Step 5: Commit** with the message `feat(web): podium leaderboard with flip re-rank`.

### Task 10: Matches list and match page

**Files:**
- Modify: `web/app/matches/page.tsx`, `web/components/match-list.tsx`, `web/app/matches/[id]/page.tsx`, `web/components/live-refresh.tsx` (restyle only)
- Create: `web/components/match/seat-strip.tsx`, `web/components/match/event-rail.tsx`, `web/components/match/match.test.tsx`

**Interfaces:**
- Consumes: `ArenaStage mode="controlled"` (through #18's `replay-viewer` props), `eventsFrom`, `BotCharacter`, `Status`.
- Produces: `<EventRail events={ArenaEvent[]} frames={number} frame={number} onSeek={(f) => void} />`, a scrubber with event markers. The markers are coloured by slot and labelled for screen readers ("Red knocked out Blue at 1:12").

- [ ] **Step 1: Write the failing test `match.test.tsx`.**
  - EventRail renders one button per event with an accessible label.
  - Pressing ArrowRight seeks forward 10 frames.
  - A `failed` match renders `matches.error` text ("Couldn't be played: <reason>").
  - A seat whose bot was deleted renders "deleted bot" with the `'deleted'` genome.

  Run it. It should fail.

- [ ] **Step 2: Restyle the list.** Rows show the five seats as 24px characters, ordered by place, with a Status chip (Waiting, Playing, Finished, Failed). The "Playing" chip pulses on `--dur-loop`.

- [ ] **Step 3: Restyle the match page.**
  - The viewer goes on top, with EventRail under it and the seat strip beside it: the characters, places, coverage and Elo change, where Elo uses ScrambleNumber once.
  - The winner card fx plays when playback reaches the last frame.
  - Queued or running matches keep the `live-refresh` behaviour and show `CellLoader` with "Not finished yet".
  - A replay that fails to load shows the static final board plus "Download replay".

- [ ] **Step 4: Run the tests.** They should pass. Then verify using the closer.

- [ ] **Step 5: Commit** with the message `feat(web): match list and match viewer redesign`.

### Task 11: Bot profile (`/bots/[name]`)

**Files:**
- Modify: `web/app/bots/[name]/page.tsx`, `web/components/elo-line.tsx`
- Create: `web/components/bot/profile-card.tsx`, `web/components/bot/profile.test.tsx`

**Layout:**
- **Profile card:** the character at 160px in its signature colour, `idle` with eye-follow on fine pointers. A card tilt on fine pointers only (`pointermove` on the flat wrapper). Then name, owner, rank, rating and games.
- **Elo line:** drawn in with DrawSVG on enter.
- **Recent matches:** as in Task 10.

- [ ] **Step 1: Write the failing test `profile.test.tsx`.**
  - An unknown bot name renders `notFound`.
  - A deleted owner renders "a deleted account".
  - Zero matches renders "No matches yet. Next round 14:45".

  Run it. It should fail.

- [ ] **Step 2: Implement it.** Run the test. It should pass.

- [ ] **Step 3: Verify** using the closer, including the shared-element morph from a leaderboard row.

- [ ] **Step 4: Commit** with the message `feat(web): bot profile card with character`.

### Task 12: Your bot (`/me`) and the upload wait states

**Files:**
- Modify: `web/app/me/page.tsx`, `web/app/me/upload-form.tsx`, `web/components/submit-button.tsx`
- Create: `web/components/me/checking-panel.tsx`, `web/components/me/me.test.tsx`
- Unchanged: `web/app/me/actions.ts` is not touched.

**Layout:**
- **Header:** the bot character, which links to the Forge (Task 13).
- **Status:** the active version.
- **Upload:** a drop zone with a hairline cell. When dragged over, the cell crosshairs move outward by 4px.
- **Versions:** the versions table.

**Checking panel**, following the wait-state rules (`research/skills-and-vault.md` rule 36):
- Under 1 s: nothing new.
- Over 1 s: the character switches to `working`, with a line "Checking version 4".
- Over 3 s: the panel expands to show the stage list, using only states that actually exist: pending, then validating, then active or rejected.
- Rejected: a list of violations with line numbers. The character renders `dead`, which is calm, not alarming.
- Active: the character plays `win` once, plus a toast "Version 4 is live".

- [ ] **Step 1: Write the failing test `me.test.tsx`.**
  - A double submit while pending is ignored (`aria-disabled`).
  - A `.ipynb` file shows "Export it as .py".
  - A file over 1 MB shows the size error with focus kept on the picker.
  - A rejected status renders every violation line.
  - A signed-out visitor is redirected to `/sign-in?next=/me`.

  Run it. It should fail. Some of these cases may already be covered by `upload-rules`; reuse those tests rather than duplicating them.

- [ ] **Step 2: Implement it.** Run the test. It should pass.

- [ ] **Step 3: Verify** using the closer, with a real upload of `D:\Coding\papersseum\my_agent.py` against the dev database. That needs a worker running; if none is, the panel staying in "Checking" is the expected state, and you note it.

- [ ] **Step 4: Commit** with the message `feat(web): your-bot page with honest checking states`.

### Task 13: Bot Forge (`/me/forge`)

**Files:**
- Create: `web/app/me/forge/page.tsx`, `web/app/me/forge/forge.tsx`, `web/app/me/forge/forge.module.css`, `web/app/me/forge/actions.ts`, `web/app/me/forge/forge.test.tsx`

**Interfaces:**
- Consumes: `BotGenome`, `parseGenome`, `serializeGenome`, `BotCharacter`, `Tabs`, `Toast`.
- Produces: `saveAppearance(formData)`, a server action that validates with `parseGenome` and writes `bots.appearance`. **It is blocked on ask A1.** Until A1 lands, the Save button is replaced by "Saving characters is coming soon" and nothing is persisted. The Forge still works as a preview.

**Layout:**
- **Preview:** the character at 240px on the left, on a ground tile in the selected signature colour, with eyes following the cursor.
- **Parts:** tabs on the right for Head, Eyes, Antenna, Mouth, Pattern and Colour. Each tab is a grid of options, each drawn as a mini character.
- **Part change:** an anime.js grid rebuild. The cells that differ scatter (scale 0, from the centre, 40 ms stagger) and the new cells assemble, for about 400 ms in total.
- **Randomise:** re-seeds the character and plays the rebuild.
- **Reset:** goes back to `genomeFromSeed(bot.name)`.
- **Keyboard:** the arrow keys move through options inside a tab, and Cmd+Z / Ctrl+Z undoes the last change through a local stack of 20 entries.
- **"Try it in a match":** a preview that drops the character into a 6 s scripted arena loop.

- [ ] **Step 1: Write the failing test `forge.test.tsx`.**
  - Picking eyes 3 updates the preview's `data-genome` attribute.
  - Undo restores the previous genome.
  - Reset equals `genomeFromSeed(name)`.
  - The Save action rejects `{ head: 9 }` with "That character could not be saved".
  - When the feature flag `NEXT_PUBLIC_FORGE_SAVE !== '1'`, no Save button renders.

  Run it. It should fail.

- [ ] **Step 2: Implement the forge UI and the action.** The flag stays off by default. Run the tests. They should pass.

- [ ] **Step 3: Read the genome everywhere.** Once A1 lands, `queries.ts` returns `appearance` and every `genomeFromSeed(bot.name)` call site becomes `parseGenome(bot.appearance) ?? genomeFromSeed(bot.name)`. Write that helper now as `lib/character/for-bot.ts`, with a test, and use it at every call site from Task 7 onward, so the switch later is a single flag flip.

- [ ] **Step 4: Verify** using the closer. Also do a keyboard-only pass through the whole forge.

- [ ] **Step 5: Commit** with the message `feat(web): bot forge character customiser (save behind flag)`.

### Task 14: Docs hub (`/docs`) and restyling Learn

**Files:**
- Create: `web/lib/docs/source.ts`, `web/lib/docs/source.test.ts`, `web/app/docs/layout.tsx`, `web/app/docs/page.tsx`, `web/app/docs/[...slug]/page.tsx`, `web/components/docs/toc.tsx`, `web/components/docs/code-cell.tsx`, `web/components/docs/obs-explorer.tsx`, `web/app/docs/docs.module.css`
- Modify: `web/app/getting-started/page.tsx`. It becomes a permanent redirect to `/docs/getting-started`, and its text moves verbatim into `docs/getting-started` as a TSX page with the same text.

**Interfaces:**
- Produces:
  - `getDoc(slug: string[]): { title: string; html: string; headings: { id: string; text: string; depth: number }[] } | null`.
  - `DOC_ROUTES`. The routes are:
    - `competition`: `COMPETITION.md`, split by its h2 sections into sub-pages `competition/quick-start`, `/the-game`, `/what-you-submit`, `/how-it-runs`, `/sandbox`, `/deep-learning`, `/commands`, `/faq`.
    - `package`: `README.md`.
    - `getting-started`.
    - `baselines`: lists `papersseum/agents/*.py` with source shown read-only.
    - `starter`: shows `papersseum/templates.py` `STARTER_AGENT` read-only.

**Rules:**
- The markdown is read from the repo root at build time and rendered through the remark and rehype stack #14 already installed (`remark-gfm`, `rehype-slug`, `rehype-highlight`). We never edit the source files.
- The `[START DATE]` and `[URL]` placeholders in `COMPETITION.md` render as they are, with a visible "to be announced" style on bracketed tokens. The organiser fills them in.
- The docs hub page shows cards (a hairline grid with cursor glow) for each resource, plus "Learn RL from zero" linking to `/learn`.

**Visual aids** (new presentation, no content change):
- **`ObsExplorer`, next to "What your bot sees":**
  - A live 31x31 local view drawn from a scripted board.
  - A toggle for each of the 16 channels, labelled with the exact names from `channels.py`.
  - The 0/1/2 action keys shown as a little character turning.
- **CLI blocks:** rendered as `CodeCell` with a copy button that shows "Copied" for 1.2 s.
- **Limits table:** the same numbers, set as large figures.

- [ ] **Step 1: Write the failing test `source.test.ts`.**
  - `getDoc(['competition', 'faq'])` returns HTML containing every `###` question from `COMPETITION.md` section 8.
  - The concatenated text of all competition sub-pages, with tags stripped and whitespace normalised, equals the text of `COMPETITION.md` rendered whole. This is the "no content change" guard.
  - An unknown slug returns `null`.

  Run it. It should fail.

- [ ] **Step 2: Implement `source.ts`.** Use `fs.readFileSync(path.join(process.cwd(), '..', 'COMPETITION.md'))`. Check that the Vercel "include files outside root" note from #14 covers this. If it doesn't, copy the files at build time with the `sync:learn` pattern into `web/.generated/docs/`. Run the test. It should pass.

- [ ] **Step 3: Build the docs layout.**
  - Left: a sidebar with sections, plus a sticky TOC on the right.
  - The TOC highlights the current heading through ScrollTrigger and scrolls with Lenis.
  - Reading measure is 68ch.
  - Code blocks have `data-lenis-prevent`.

- [ ] **Step 4: Build `ObsExplorer` and `CodeCell`.** Reduced motion: the explorer is still fully interactive, with instant channel toggles.

- [ ] **Step 5: Restyle Learn through tokens only.**
  - Check `/learn` and one chapter in both themes.
  - If `learn.css` uses a token that now looks wrong, fix it in `learn.css` and leave the MDX content alone.
  - Coordinate with the author of #15 to #19, because their PRs touch `learn.css`.

- [ ] **Step 6: Verify** using the closer, on `/docs`, `/docs/competition/the-game`, `/docs/competition/faq` and `/learn`.

- [ ] **Step 7: Commit** with the message `feat(web): docs hub re-presenting participant resources`.

### Task 15: Sign in, error, 404, empty states

**Files:**
- Modify: `web/app/sign-in/page.tsx`, `web/app/error.tsx`, `web/app/not-found.tsx`, `web/components/sign-in-button.tsx`
- Create: `web/components/shell/states.test.tsx`

**Content:**
- **Sign in:**
  - A centred card: the mark, then "Use your @iiitdmj.ac.in Google account", then the button.
  - The four coded errors get specific copy: domain refused, cancelled, expired, failed. The domain error names the exact domain.
  - While the redirect opens, the button reads "Opening Google…".
- **404:**
  - A tiny arena where a single character walks off the edge of the board and respawns, looping every 3 s.
  - Copy: "This page is outside the arena." Links: Home and Leaderboard.
  - Reduced motion: a still character.
- **Error:**
  - "Something broke while loading this page." plus Try again (calls `reset`) and Home.
  - The character renders `dead`.

- [ ] **Step 1: Write the failing test `states.test.tsx`.** Each of the four auth error codes renders its own copy. The error page has working Try again and Home actions. Run it. It should fail.

- [ ] **Step 2: Implement.** Run the test. It should pass. Then verify using the closer.

- [ ] **Step 3: Commit** with the message `feat(web): sign-in, error and not-found redesign`.

---

## Phase D: Quality

### Task 16: Full-site checks and polish

**Files:**
- Create: `web/e2e/pages.spec.ts`, `web/playwright.config.ts`
- Modify: whatever the checks surface.

- [ ] **Step 1: Write `e2e/pages.spec.ts`.** For each route (`/`, `/leaderboard`, `/matches`, one `/matches/[id]`, one `/bots/[name]`, `/docs`, `/docs/competition/the-game`, `/learn`, `/sign-in`, `/404-check`), in each of `light`, `dark` and `reduced-motion` (through `page.emulateMedia({ reducedMotion: 'reduce' })`):
  - It loads with status 200, or 404 on the not-found route.
  - There are no console errors.
  - No element with `[data-reveal]` has a computed opacity under 1 after `networkidle` plus 2 s.
  - It saves one screenshot to `e2e/__shots__/`.

  Add a navigation-loop test: Home to Leaderboard to Home 20 times, after which `ScrollTrigger.getAll().length` equals the count after the first Home load.

- [ ] **Step 2: Run** `npx playwright test`. Fix whatever fails, and repeat until it passes.

- [ ] **Step 3: Run the critique pass.**
  - Invoke `ui-review` on Home, Leaderboard, Match, Forge and Docs.
  - Then invoke `design-is` for the scorecard.
  - Fix severity 3 and 4 items. List the rest in the PR.

- [ ] **Step 4: Check accessibility.**
  - `chrome-devtools-mcp:a11y-debugging` on Home and Forge.
  - Contrast AA for the muted text in both themes. The slot colours on paper fail as text, so they're never used as text colour; check this with a grep for `color: var(--slot`.

- [ ] **Step 5: Check performance.**
  - `npm run build`, then record first-load JS per route.
  - Lighthouse on `/` and `/leaderboard`.
  - A memory check for GSAP cleanup on the match page through `chrome-devtools-mcp:memory-leak-debugging`.
  - Budget: the motion layer adds at most 120 KB gzip on `/`; SplitText, ScrambleText and DrawSVG are chunked.

- [ ] **Step 6: Run** `npm run lint && npm run typecheck && npm test && npx playwright test`. All must pass.

- [ ] **Step 7: Commit** with the message `test(web): page checks across themes and reduced motion`.

- [ ] **Step 8: PR.**
  - Push the branch and open a PR to `main` with screenshots in both themes.
  - Link it in this thread with `link_pull_request`.
  - Watch CI to green with `gh run watch`.
  - The PR description goes through `unslop`.
  - Size: this is a large PR. Split it into a stack at the phase boundaries (A, B, C1 home plus leaderboard, C2 match, profile and me, C3 forge plus docs, D) so the web owner can review each part.

---

## Asks for the infra owner (not our tasks)

| # | Ask | Why | Needed by |
|---|---|---|---|
| A1 | Add `bots.appearance jsonb null` with a check that it's under 512 bytes. Allow the owner to update only that column through a `security definer` function `set_bot_appearance(appearance jsonb)` that validates the key set. Return it from the leaderboard, match seats and bot profile queries | Persist Bot Forge characters | Task 13 save; until then the deterministic fallback |
| A2 | Dropped. The banner reads `GET /api/status` (plan 09 Task B2), which reads the heartbeat on the server | "Matches are paused" banner | n/a |
| A3 | An optional `NEXT_PUBLIC_SITE_URL` env var on the hosting platform | Absolute OG image URLs | Task 3 |

---

## Self-review

**Spec coverage:**
- Logo and favicon: Task 3.
- Current fonts and colours kept: Task 1.
- Black and white with multi accents: the Global Constraints and the Direction section.
- GSAP and anime.js heavy, with a clear split: Task 2 and every page task.
- Character arena: Tasks 4, 7 and 8.
- Customise your bot: Task 13.
- Open PRs used: #18 in Tasks 1, 7 and 10; #14 in Tasks 1 and 14.
- Docs and resources re-presented without changing content: Task 14, plus the equality test.
- Reference styles: the Direction section.
- Skills: `frontend-design` (Direction), `motion-system` (Task 2), `transitions-dev` (Task 5), the `gsap-*` skills (Tasks 2 and 6 to 11), `libraries-dev` (considered and declined, Decision 1), `ui-review` and `design-is` (Task 16).
- Infra out of scope: the asks table.

**Placeholder scan:**
- Visual layout steps describe the target precisely, but they don't carry full component code. Their exact form is settled in the playground with the user before the code is written.
- Every logic unit (theme, motion tokens, genome, heads, story script, docs source, the ui behaviours) has its test written out.

**Type consistency:**
- `BotGenome`, `CharacterState`, `ArenaSeat`, `ArenaEvent`, `staggerFor`, `dur` and `durMs` are named the same way in every task.
- `genomeFromSeed` and `parseGenome` are combined in `for-bot.ts` (Task 13, Step 3) and used from Task 7 onward.

## What would change this plan

- **The pixel characters don't read as distinct at 24px in the playground (Task 4, Step 6).** Move to 16x16 parts before building pages on top of them.
- **PR #18 changes direction or stalls.** Task 7 then builds `ArenaStage` on today's `board-replay.tsx` only, and the match page keeps its current table until the replay lands.
- **The user wants anime.js to own more.** The ownership table in the Global Constraints is the single place to change that. Never split one element across the two engines.
