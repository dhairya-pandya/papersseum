# Papersseum design system

How the web app looks, moves and behaves, and why. The code is the source of truth. This file says where each rule lives, so a change starts in the right place.

| Layer | Lives in |
| --- | --- |
| Tokens (colour, space, radius, z, motion, fonts) | `styles/tokens.css` |
| Type scale, focus ring, hairline grid, utility classes | `styles/base.css` |
| CSS micro-interactions and reduced motion | `styles/motion.css` |
| Motion tokens for JS (GSAP, anime.js) | `lib/motion.ts`, kept equal to the CSS by `tests/unit/lib/motion.test.ts` |
| Rules agents and reviewers must follow | `CLAUDE.md` |
| Primitives | `components/ui/` |
| Brand mark, loader | `components/brand/` |
| Pixel bot characters | `lib/character/`, `components/character/` |

---

## 1. Concept: the board is the brand

The logo is a 3x3 grid: four inked cells around an empty centre. Five cells take part in the mark, and Papersseum has five players a match. Every motif grows from that grid:

- The route transition reveals a page through a 3x3 cell wipe.
- The loader is the same 3x3 grid.
- Bots are pixel characters on a cell grid.
- Sections sit on a hairline grid, with crosshair marks at its corners.
- On the board, territory captures fill cell by cell.

**Spend the expressive budget in four places and keep the rest quiet:** the home arena, the match viewer, the Bot Forge, and the moments of winning or ranking up. Tables people scan every day (leaderboard rows, match lists) stay calm and fast.

**Colour is a stage for five actors.** The UI is ink on paper. The five player colours appear only where a player is: on the board, on a character's accent cells, on a swatch, or in a winner moment. A player colour never means "primary".

## 2. Principles

1. **Subtract by default.** Treat every first draft as something to cut. Only text that gives the user something stays; labels and captions that repeat what's visible go. (The hero lost its status line, the board overlay lost its clock and its event feed for this reason.)
2. **Bold in one place.** One memorable element per screen, everything around it disciplined.
3. **Borders and colour, never gradients or shadows.** No `box-shadow` with blur, no `drop-shadow`, no `text-shadow`, no gradient fills, overlays or fade-outs. Separate with a 1px `--rule` or `--rule-soft`, or `--text` for a strong rule. Highlight with a token, a slot colour or a flat `color-mix()` fill.
4. **Light type.** Geist at 300, 400 and 500 only. Hierarchy comes from size and tracking, not weight. `b` and `strong` render at 500.
5. **Every state is designed.** Empty, loading, error, partial, offline and stale have their own copy and layout before a screen counts as done (section 9).
6. **Copy is plain.** Short sentences, no em dashes or en dashes anywhere, in copy, code or comments.
7. **Checked, not assumed.** Every visual change is loaded in a browser in light and dark and at a 390 px phone width.

## 3. References and what we took

| Reference | Taken |
| --- | --- |
| x.ai/bot | The product shown doing its job inside the hero: here, a live match replay |
| Awwwards | Accent reserved for score and win, large numerals for ranks, full-bleed masthead type |
| Vercel | Hairline grid with crosshair marks; a pixel face as a second voice (Geist Pixel) |
| Supabase | A cursor glow on bordered cells. Built into `Cell` but not used on any page, because it's a gradient (section 14) |

The measured tokens, fonts and layouts of these sites are in `specs/redesign/research/references.md`, which stays on the local branch.

## 4. Colour

Tokens are two tiers. Primitives (`--paper`, `--ink`) are raw values; everything else is a semantic alias, and components only use the aliases.

| Token | Light | Dark | Role |
| --- | --- | --- | --- |
| `--bg` (`--paper`) | `#fafaf8` | `#121212` | Page |
| `--surface` | `#ffffff` | `#181818` | Panels, cards, form fields |
| `--text` (`--ink`) | `#111111` | `#e8e8e6` | Body text, strong rules, primary button |
| `--muted` | `#666666` | `#9a9a9a` | Secondary text, labels |
| `--rule` | `#e4e4e0` | `#2a2a2a` | Default 1px border |
| `--rule-soft` | `#efefeb` | `#222222` | Row dividers, quiet fills |
| `--up` | `#1f7a4d` | `#5cc98f` | Rating up, success |
| `--down` | `#b23b2a` | `#ef7d6b` | Rating down, errors, destructive |
| `--ground` | `#efefec` | `#1f1f1f` | Empty arena cells |
| `--head` | `#111111` | `#f5f5f5` | Snake heads on the board |

Neither neutral is pure black or white: the paper is warm (`#fafaf8`) and the dark theme sits at `#121212`.

**Player colours** are identical to `papersseum/render.py`, so the web board and rendered videos match:

| Slot | Colour | Ghost fill |
| --- | --- | --- |
| `--slot-0` | `#ff4d5e` red | `--slot-0-ghost`, 8% in OKLCH |
| `--slot-1` | `#4d9dff` blue | `--slot-1-ghost` |
| `--slot-2` | `#35e07f` green | `--slot-2-ghost` |
| `--slot-3` | `#ffd23f` yellow | `--slot-3-ghost` |
| `--slot-4` | `#b36bff` purple | `--slot-4-ghost` |

Rules:
- Slot colours mean a player. The one exception is deliberate: the ink button's hover fill is `--slot-3` yellow with `#111111` type, in both themes.
- Status colour is never the only signal. `Status` pairs each tone with its own shape and a word.
- Tints for hover or selection are a flat `color-mix(in srgb, var(--c) 14%, transparent)`, never a gradient.
- Theme: the system setting by default, with a manual Light, Dark or System toggle in the footer (`lib/theme.ts`). It sets `data-theme` on `<html>`, and the board canvas repaints live when it changes.

## 5. Typography

| Family | Variable | Use |
| --- | --- | --- |
| Geist | `--sans`, `--font-display` | Everything by default |
| Geist Mono | `--mono` | Labels, eyebrows, code, timestamps, hashes |
| Geist Pixel Square | `--font-pixel` | Ranks, big numerals, glyphs on the board and timeline |

Scale: base 15px, ratio 1.2 (`styles/base.css`).

| Token | Size | Typical use |
| --- | --- | --- |
| `--text-xs` | 12px | Eyebrows, mono labels, small buttons |
| `--text-sm` | 13px | Table meta, captions |
| `--text-md` | 15px | Body |
| `--text-lg` | 18px | Lede |
| `--text-xl` | 21.6px | Section titles |
| `--text-2xl` | 26px | Page titles on dense pages |
| `--text-3xl` | 31px | |
| `--text-4xl` | 37.3px | |
| `--text-display` | `clamp(2.5rem, 6vw + 1rem, 6rem)` | Display headlines |

Roles and settings:
- `.display`: weight 400, tracking `-0.04em`, leading 0.95, `text-wrap: balance`.
- `.lede`: 18px, leading 1.5, muted, `max-width: 56ch`, `text-wrap: pretty`.
- `.eyebrow`: mono 12px, tracking `0.02em`, muted.
- Large headings use weight 300 with negative tracking (`-0.04em` to `-0.05em`).
- The home wordmark is sized in container units (`font-size: 17cqi`) so it fills the hero at any width, with `padding-bottom: 0.2em` so descenders don't clip.
- Numbers in tables use `font-variant-numeric: tabular-nums`.

## 6. Space, layout and breakpoints

- **Space scale, base 4:** `--space-1` 4, `-2` 8, `-3` 12, `-4` 16, `-5` 20, `-6` 24, `-7` 32, `-8` 48, `-9` 64, `-10` 96 px. Padding, gaps and radii come from it; an off-scale value gets a comment.
- **Content width:** `--content: 1120px` inside `main.wrap`.
- **Full-bleed sections** (the home hero) break out with `width: 100vw; margin-left: calc(50% - 50vw)` and side padding `clamp(20px, 3vw, 48px)`. The hero fills the viewport below the header (`min-height: calc(100svh - var(--hero-top))`, measured by `components/home/hero-fit.tsx`) and its content is bottom-aligned.
- **Container queries:** the hero sets `container-type: inline-size`, and its type and board are sized in `cqi`, so the hero scales by its own width, not the window.
- **Breakpoints in use:** 390px (the phone check), 640px (phone-only notes such as "Best on a computer"), 720px (dense rows collapse to two lines). Hover-only styling is gated to `(hover: hover) and (pointer: fine)`.
- **Hit targets:** buttons are 36px tall (28px for `sm`); dense rows are at least 52px.

## 7. Borders, radius, elevation, layers

- **Borders:** 1px `--rule` by default, `--rule-soft` for row dividers, `--text` for a strong top rule (the start of a section or a season strip). Warnings use a 3px coloured left rule (`--slot-3` caution, `--down` failure) on a bordered row.
- **Radius:** `--radius-1` 4px, `--radius-2` 6px (buttons), `--radius-3` 10px. Most structure is square: rows, tables and panels have no radius.
- **Elevation** is contrast plus a hairline, never a shadow. Overlays (drawer, toast, tooltip) sit on `--surface` with a `--rule` border.
- **Hairline grid:** `.grid-cell` draws its 1px border with `--hairline` (a box-shadow with 1px spread and no blur, so cells share edges without doubling them) and two 7px crosshair marks drawn with single-colour `linear-gradient` strokes. These are line drawing, not gradients or shadows in the visual sense, and they're the only sanctioned uses of either property.
- **Layers:** `--z-base` 0, `--z-raised` 10, `--z-sticky` 30 (sticky header, pinned leaderboard row), `--z-overlay` 50, `--z-modal` 60, `--z-popover` 70.
- **Focus:** `:focus-visible` gets a 2px `--ink` outline with a 2px offset. Keyboard focus also triggers the same visual state as hover on buttons.
- **Selection:** ink background, paper text.

## 8. Motion

### Tokens

| Token | Value | Use |
| --- | --- | --- |
| `--dur-instant` | 70ms | Press, row hover, micro feedback |
| `--dur-fast` | 140ms | Hover, focus, colour, most UI |
| `--dur-moderate` | 240ms | Entrances: menus, popovers, accordions |
| `--dur-slow` | 420ms | Drawers, route transition, reveals |
| `--dur-loop` | 1.6s | Ambient loops only (skeleton pulse) |
| `--ease-smooth` | `cubic-bezier(0.23, 1, 0.32, 1)` | Default strong ease-out, also exits |
| `--ease-swing` | `cubic-bezier(0.32, 0.72, 0, 1)` | Panels, drawers, slides |
| `--ease-move` | `cubic-bezier(0.77, 0, 0.175, 1)` | On-screen movement and morphing |
| `--press-scale` | 0.96 | Pressed state (`[data-press]`) |

The same values exist in `lib/motion.ts` for GSAP and anime.js (`dur`, `ease`, `bezier`), with a stagger of 40ms per item, capped so a whole sequence stays under 500ms.

### Rules

- Every animation names its job: feedback, spatial or continuity. If removing it leaves the meaning intact, it goes.
- Durations and curves come from tokens. No inline `ms` or `cubic-bezier`.
- Animate `transform` and `opacity` only, never layout properties. Never `transition: all`; name each property.
- Never ease-in on interactive UI. Entrances ease out; exits are shorter on the same curve.
- No entrance from `scale(0)`. Overshoot stays under `scale(1.05)`.
- One ambient loop per scene.
- CSS handles UI chrome (hover, focus, tooltip, dropdown, tabs, skeleton, accordion). GSAP handles timelines and scroll; anime.js handles character idles; Lenis smooths scrolling on Home, Docs and Learn.

### Reduced motion is a second design, not "off"

- `[data-reveal]` hides content only while `html.js` is set and `prefers-reduced-motion: no-preference` holds, with a fail-safe keyframe that shows it anyway. With JS off or reduced motion on, every page renders fully.
- Under `reduce`, fades stay but run at `--dur-instant`, and transforms, loops and the cell wipe are dropped.
- `useReducedMotion()` (`lib/reduced-motion.ts`) uses `useSyncExternalStore` with a server snapshot of `true`, so server HTML never renders a pre-animation state.
- `tests/unit/styles/motion-safe-initial-state.test.ts` fails the build if any `opacity: 0` or transform initial state escapes the reduced-motion gate.

### Signature moments

| Where | Moment |
| --- | --- |
| Route change | A 3x3 cell wipe in ink, 420ms (React `ViewTransition`, CSS keyframes on an `@property --cell`) |
| Home | A live arena replay as the hero board, with pixel characters riding the snake heads |
| Leaderboard | A podium for the top three, rank numerals in pixel type |
| Match viewer | Key moments on the timeline (✕ knockout, ■ capture, ▲ lead change); clicking one seeks to two seconds before it |
| Buttons | A fill rises from the bottom edge on hover and leaves through the top, while the label rolls up one line |

## 9. States and edge cases

Each screen enumerates empty, loading, error, partial, success and offline before it's built. The audit behind this covered 165 cases from the FigJam flows. The shared patterns:

| Situation | Pattern |
| --- | --- |
| Loading | Skeleton rows at the real row height, bordered, pulsing only when motion is allowed. No shimmer gradient. A viewer-sized frame holds the board's space ("Preparing replay"). |
| Empty | `EmptyState` with the reason and one next step (Get started, upload, when the first round runs) |
| Error | Plain words about what failed and that nothing was lost. One error boundary per block (`LoadBoundary`), so one failing query doesn't blank the page. |
| Not built on the server yet | "This isn't switched on yet." The feature stays visible and nothing breaks. |
| Freshness | "Live · updated 12 s ago" on polled pages; "Offline. Showing what loaded …" when the browser is offline |
| Realtime drop | Falls back to polling and says "Reconnecting" until the channel is back |
| No rating yet | "Not rated yet", no rank, no fake number; a `P` mark under 10 games |
| Long names | Truncate with an ellipsis and the full name in `title`, checked at 32 characters and 390px |
| Destructive actions | Two-step confirm in place: the first press arms the button ("Ban rule_bender?"), and it disarms after 4s |
| Pending actions | `Button pending` keeps its width and uses `aria-disabled`, not native `disabled` |
| Time | Absolute times are labelled IST |
| Your own row | Tinted with a flat `color-mix`, marked "you", sticky while scrolling |

## 10. Components

`components/ui/` holds the primitives. Each takes its colours from tokens, so a surface can recolour it through variables.

| Component | Notes |
| --- | --- |
| `Button`, `ButtonLink` | Variants `ink`, `ghost`, `link`; sizes `md` (36px) and `sm` (28px); rising fill and rolling label on hover; `pending` with a fixed width |
| `Chip` | Optional slot colour, selectable |
| `Status` | Tones `live`, `waiting`, `done`, `failed`, `paused`, each with its own shape plus a word |
| `Table`, `Th`, `Td` | Captioned, `num` for tabular numbers, `truncate` for long text |
| `Tabs` | A 1px indicator bar positioned from JS variables |
| `Tooltip`, `Drawer`, `Toast` | Bordered on `--surface`, token motion, `@starting-style` entrances |
| `Skeleton`, `EmptyState`, `Stat`, `Cell` | As in section 9 |
| `ThemeToggle` | System, Light, Dark |

**Characters:** every bot gets a deterministic pixel character from its name (`genomeFromSeed`), from six head shapes, six eye styles, five antennas, four mouths, four patterns and five signature colours. A saved appearance overrides the seed. Characters stay readable at 24px and are used in tables, the podium, the board overlay and empty states.

## 11. Design engineering patterns

- **CSS Modules plus global tokens.** Components never hardcode colours, durations or radii; `app/learn/learn.css` reads token names as a contract.
- **Hydration-safe clocks.** Anything time-based on the client (elapsed timers, "updated N s ago", reduced motion, online status) reads through `useSyncExternalStore` with a server snapshot, so server and client HTML match.
- **Next 16 Cache Components.** `await connection()` before reading `Date.now()` in server render, `searchParams` read inside `Suspense`, and live routes such as `/api/status` marked dynamic.
- **Purity.** Data loading and the clock live outside components (see `app/admin/page.tsx`), which keeps the React purity lint quiet without suppressions.
- **Accessibility.** Visible focus everywhere, `aria-disabled` over `disabled`, status messages in `role="status"` or `role="alert"`, a keyboard and screen-reader list for anything shown only as pointer targets (key moments), and colour never the only signal.

## 12. Process and tooling

- **Playground first.** New directions are built as variants in a dev-only `/playground/<name>` route (the three hero options lived at `/playground/hero?v=`), then the chosen one is ported into the real page.
- **Agentation** (dev only) puts a feedback toolbar on every page. Comments come back as "Page Feedback" pinned to the element, which is how the hero, buttons, FAQ, Matches and Learn reviews were run.
- **Dev login** (`/dev/login?as=newcomer|player|banned|organiser`) shows every signed-in state from fixtures, so flows can be reviewed without real accounts. Its writes never reach the database.
- **FigJam board** (`CqFXPKq02r0qmPv17SphFt`): sitemap, architecture, state machines, the six flows, the screen-state matrix and the edge cases. The gap list it produced drove the Welcome, upload progress, freshness, leaderboard, key moments and organiser work.
- **Verification:** every visual change was loaded in a browser in light and dark at desktop width and 390px. Typecheck, lint, unit tests and `next build` run before a PR.

## 13. Skills and knowledge used

| Source | What it contributed |
| --- | --- |
| `frontend-design` skill | The hero direction and the three masthead variants |
| `motion-system` skill and the Shopstr redesign tokens | The four-duration, three-curve token set, press scale, "never ease-in on UI" |
| `transitions-dev` skill | Recipes for dropdown, tooltip, tabs, accordion, skeleton, number pop |
| `gsap-*` skills (core, timeline, ScrollTrigger, React, plugins, performance) | The home timeline and scroll scrub, SplitText line reveals, cleanup on route change |
| `design-slice` skill | The task analysis: every task, issue and state per user, and the edge-case audit |
| `figma-use` and `figma-use-figjam` skills | Reading and building the FigJam flows board |
| `unslop` skill | The pass on all user-facing copy and docs |
| Vault: Design Engineering notes | Every animation names its job; the removal test; elevation is contrast plus hairline; base-4 grid; one type ratio; reduced motion as a second language; wait-state rules for the check panel |
| Product designer reviews | No gradients or shadows, light type, decluttered hero, full-bleed layout, stronger get-started, a visual Learn course map, premium button hovers |

The full source-by-source guidance, as numbered rules with citations, is in `specs/redesign/research/skills-and-vault.md` on the local branch.

## 14. Known exceptions and gaps

- `.grid-cell` uses a no-blur box-shadow hairline and single-colour gradient strokes for its crosshairs (section 7). They stay because they draw lines, not depth or fades.
- The ink button's yellow hover is the one non-player use of a slot colour.
- `Cell` has a cursor glow drawn with a `radial-gradient`, from the Supabase reference. It predates the no-gradient rule and only the UI playground uses it. Replace it with a border-colour change before putting it on a page.
- At 390px the Versions table's Details column gets tall when a rejected version has several fix hints.
- `/terms` is held back until the organisers fill in its placeholders.
