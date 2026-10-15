# Papersseum redesign: design and motion guidance from skills and vault

Date: 2026-10-15. Read-only research. Sources: skills in `C:\Users\ashut\.claude\skills\`, plugin caches in `C:\Users\ashut\.claude\plugins\cache\`, Obsidian vault at `C:\Users\ashut\Vault`.

Target: Next.js 16.4, React 19.3, Tailwind 4, GSAP + anime.js heavy, black and white with multi accent colours, visual and animation heavy, game arena with customisable bot characters. Neither `gsap`, `@gsap/react` nor `animejs` is in `web/package.json` yet.

## 0. Findings about the sources themselves

- **No `*taste*` skill exists** on disk or in any plugin cache. The nearest things are the vault note `20 Areas/Design Engineering/Practice/Taste is editing, because models add by default.md` (section 1, rules 1 to 4) and the two `frontend-design` skills.
- **No anime.js skill exists.** There is no anime.js guidance anywhere in skills or vault. The only trace is the Shopstr redesign, which ships anime.js 4 next to framer-motion 12, gsap 3.13 and three (`20 Areas/Bitcoin OSS/Shopstr design dossier.md`, "The Redesign build"). Section 3 below therefore extrapolates anime.js rules from the GSAP skills and says so.
- **Two `frontend-design` copies differ materially.** User copy `skills/frontend-design/SKILL.md` (4.4 KB, "pick a BOLD aesthetic extreme", motion = one orchestrated page load with staggered reveals, Motion library for React). Plugin copy `plugins/cache/claude-plugins-official/frontend-design/<hash>/skills/frontend-design/SKILL.md` (9.4 KB, 14 identical hashes, newest `c2bdb427efe8`): design plan first, anti-template calibration list, restraint rule. Where they disagree on motion, the plugin copy and `motion-system` are stricter. Use the plugin copy's process and the user copy's "commit to one extreme" intent.
- **The papersseum repo is not in the vault.** `grep -ri papersseum` over the vault returns nothing. Project context comes from `D:\Coding\papersseum\web\specs\2026-10-13-web-app-design.md` and `2026-10-15-constraints.md` (the "A · Paper" direction, five player colours, replay file sizes). The redesign overrides "no animation, no pills, no gradients" from that older spec, so treat those as superseded, but keep what still helps: the five slot colours, tabular figures, and "colour is never the only carrier of information".
- `motion-system` says "No JS animation library for UI motion". This project has chosen GSAP + anime.js, so the rule narrows to: CSS handles UI micro-transitions (hover, focus, dropdown, tooltip); GSAP/anime.js handle the arena, sequences, scroll and SVG. See rule 12.

---

## 1. Binding rules (do and do not)

Source tags: MS = `skills/motion-system/SKILL.md`; TD = `skills/transitions-dev/SKILL.md`; FD-P = plugin `frontend-design` SKILL.md; FD-U = user `frontend-design` SKILL.md; G-core / G-react / G-st / G-tl / G-perf / G-plug = `skills/gsap-*/SKILL.md`; LIB = `skills/libraries-dev/SKILL.md` and `references/05-bot-avatars.md`; HF = `skills/hyperframes-creative/references/*`; V = vault note under `C:\Users\ashut\Vault\20 Areas\Design Engineering\` (folder given).

### Process and taste

1. **Subtract by default.** Treat every generated output as a draft to cut. Spend novelty in one place (here: the arena and the bot characters), follow patterns everywhere else. Ask "should this exist" before "how should this look". Source: V `Practice/Taste is editing, because models add by default.md`; FD-P "Restraint and self-critique".
2. **Plan before code.** Write a compact token plan (4 to 6 named hex colours, type roles, layout concept in one sentence plus ASCII wireframe), review it against the brief, revise anything that reads as a generic default, then build. Source: FD-P "Process".
3. **Be bold in one place.** One memorable element, everything around it quiet and disciplined. "Remove one accessory before leaving the house." Source: FD-P; FD-U ("bold maximalism and refined minimalism both work, the key is intentionality").
4. **Go wide, then narrow.** Five throwaway variants (expect three bad), survivors into a dev-only `/playground/*` route inside the app repo with real tokens, DialKit for live dials. Agree the objects and actions (arena, bot, match, season) before any pixels. Source: V `Practice/Explore wide in throwaway media, refine narrow in a code playground.md`.
5. **Every animation names its job**: feedback, spatial, or continuity. No job, no animation. Source: MS "Every animation names its job".
6. **The removal test.** If removing the animation leaves the meaning intact, it is decoration. Enter, exit and reorder are the only three state changes that need motion. Use one channel of motion per state change, not four. Source: V `Craft-Motion/Motion should carry state, not repeat it.md`.
7. **Reverse retraces forward.** A drawer that enters from the right exits to the right. Modals exit in place. Forward pagination enters from the right and exits left. Source: same note.

### Motion values and tokens

8. **Four durations, four curves, named as tokens, never inlined.** Adding a fifth means the scale is wrong. Zero hardcoded `cubic-bezier` or `ms` in component files. Source: MS Hard rules 1 and Step 5. (Values in section 2.)
9. **Fade in fast, overshoot slightly, settle.** Opacity finishes before transform. Overshoot 2 to 5 percent, never above `scale(1.05)`; above about 400 px element size, no overshoot. Source: MS "The one principle", Hard rules 3 and 4, modal reasoning.
10. **Never animate layout properties** (`width`, `height`, `top`, `left`, `margin`, `padding`). Animate `transform` (`x`, `y`, `scale`, `rotation`) and `opacity`, plus `box-shadow`, colours. Only exception: `grid-template-rows: 0fr to 1fr` for accordions. Source: MS rule 2; G-perf "Prefer Transform and Opacity"; G-core "Do Not".
11. **Never `transition: all`.** Name every property. Source: MS anti-patterns; TD "Common mistakes".
12. **CSS for UI chrome, JS library for sequences.** Hover, focus, tooltip, dropdown, tabs, skeleton: CSS with tokens (TD recipes). GSAP: timelines, scroll, pinned sections, SVG paths, text splitting, Flip. anime.js: the stated use is lightweight per-element and SVG work; do not run both engines on the same element. Source: MS rule 6 and "Which skill when", G-core "When to Use GSAP".
13. **Tween for clicks, spring for gestures.** A known target and deterministic trigger (menu, tooltip, tab) gets a tween. Drag, flick, swipe, release-velocity interactions get a spring. Bounce implies weight: do not bounce a thing with no physical source. Source: V `Craft-Motion/A spring bounces when the model requires momentum; a tween does not.md`.
14. **Easing direction.** `.out` for entrances (default), `.in` for exits, `.inOut` for moves between positions. Never ease-in on interactive UI (it delays the moment the user is watching). Source: HF `motion-principles.md`; Shopstr tokens (`D:\Coding\Shopstr Redesign\styles\design-system.css` lines 150-182).
15. **Perceived-performance thresholds.** Under 100 ms is acknowledgment only (do not narrate). 150 to 300 ms is where the standard duration lives. Past 300 ms the motion must be interruptible (respond to click, scroll or key mid-flight) or be replaced by a skeleton. Past 1000 ms without acknowledgment, users leave. Every press shows feedback within 100 ms and nothing the user triggers waits on an animation before taking the next input. Source: V `Craft-Motion/Perceived performance rides three thresholds...md`; skill `ui-review/references/review-criteria.md` criterion 13.
16. **Stagger is choreography.** 40 to 60 ms per item (30 to 80 ms allowed), total sequence under 500 ms, works to about 20 items, beyond that window it (animate the first N, let the rest arrive instantly). Direction is a semantic claim: top to bottom = reading order, centre-out = focal emphasis, origin-first = "came from your action", random = noise. Source: V `Craft-Motion/Stagger is choreography...md`; HF "Choreography is hierarchy".
17. **Vary eases, speeds, directions across a sequence.** Not every tween `power2.out`, not every reveal `y:30, opacity:0`, not every scene 0.4 s. No more than 2 independent tweens with the same ease in a scene. Offset the first animation 0.1 to 0.3 s (zero delay reads as a jump cut). Entrances take longer than exits (0.4 s in, 0.25 s out). Source: HF `motion-principles.md` Guardrails.
18. **Press scale 0.96 to 0.97, no entrance from `scale(0)`, hover effects gated to `(hover: hover) and (pointer: fine)`.** Source: Shopstr redesign tokens (dossier "Motion" row) and vault note `Once AI lifts every product...` ("`active:scale-[0.97]`, no hover pop").
19. **One ambient loop per scene.** A scene may have 2 to 5 decorative elements, but they share one slow breathing, drift or pulse. Stillness after motion is a tool; pick a different ambient motion per scene or none. Source: HF `house-style.md` Background Layer, `motion-principles.md`.

### Reduced motion

20. **`prefers-reduced-motion` is mandatory and is a designed second language, not "off".** Preserve: opacity and colour transitions, scale changes under 5 percent. Shorten: any duration over 200 ms drops to about 100 ms. Replace: parallax, long translates, spring bounces, continuous background motion become fades or instant. Put reduced variants in the token layer. Test by living in OS reduced motion for a day. Source: V `Craft-Motion/prefers-reduced-motion is a design decision, not a media query.md`; MS Step 3; TD Output format rule 4.
21. **In GSAP, use `gsap.matchMedia()` with a `reduceMotion: "(prefers-reduced-motion: reduce)"` condition.** Do not nest `gsap.context()` inside matchMedia; call `mm.revert()` on unmount; `gsap.matchMediaRefresh()` after a user toggle. Source: G-core "Accessibility and responsive".
22. **Sound has no media query, so the app owns consent.** Default off, persist the preference yourself, audio never the sole carrier of a state, nothing audible before the first user gesture, skip hover cues in anything used for hours. Source: V `Craft-Interaction/Cuelume makes interaction sound...md`; `Craft-Motion/Once AI lifts...md` ("prototyped 10 sounds, shipped one subtle one, off switch in settings").

### Visual system

23. **Hierarchy tokens in two tiers.** Primitives are raw, semantics are aliases named by role ("accent", "surface-raised"), components use only semantics. Apply to spacing and radii too. Lint raw values out of component files. Source: V `Craft-Visual/Semantic tokens name intent; raw values name pigment.md`.
24. **Black and white base with scarce accents.** The Shopstr rule: neutral is primary (ink `#121212`, true-neutral ramp, zero chroma), colour earns attention by scarcity, exactly six accents defined up front, one of them not special. Papersseum already owns five slot colours: `#ff4d5e`, `#4d9dff`, `#35e07f`, `#ffd23f`, `#b36bff`. Source: `20 Areas/Bitcoin OSS/Shopstr design dossier.md`; `web/specs/2026-10-13-web-app-design.md`.
25. **OKLCH for the accent set.** One text token must work across every accent hue; cap chroma around 0.2 for accents and 0.06 for surfaces to stay in sRGB; dark mode is mostly an L flip. Source: V `Craft-Visual/OKLCH beats hex...md`.
26. **Do not use pure `#000` or `#fff` as a lazy default; tint neutrals toward the accent hue.** Hyperframes flags it as a lazy default; note that this conflicts with the user's literal "black and white" brief, so decide once and record it (suggest: ink `#0a0a0a` and paper `#fafaf8`, near-pure but tinted). Source: HF `house-style.md` Lazy Defaults and Color.
27. **Elevation is contrast plus hairline, not shadow.** Structural borders want 1.5:1 to 2:1 contrast, text 4.5:1 (WCAG AA). 0.5 px hairlines read sharper on Retina. In dark mode elevation lightens the surface. Source: V `Craft-Visual/Contrast and hairlines...md`; Shopstr "No shadows, ever".
28. **Grid: pick base 4 or base 8 and never mix.** Apply to padding, gap, icon size and radius. Off-grid values get a comment. Source: V `Craft-Visual/A 4 or 8 pixel grid...md`. Note: spacing in `armorIQ-landing` is halved, so check Tailwind 4 spacing before assuming `p-4 = 16px` (`20 Areas/Armoriq/Repos.md`).
29. **Type scale: one ratio, one base.** 1.125 to 1.2 for dense data views (leaderboard, match tables), 1.333 and up for marketing and arena headlines. Neighbouring elements a step apart. Fluid via `clamp()` with `rem` min and max. Cut font sizes hard (Brian Collins went from 12 to 2). Source: V `Craft-Visual/A modular type scale...md`, `clamp()...md`, `Practice/Taste is editing...md`.
30. **Concentric radii.** Inner radius = outer radius minus padding. Oversized radii read toy, not premium (Shopstr pulled radii in 25 to 30 percent). Source: V `Craft-Visual/Concentric corner radii...md`; Shopstr dossier.
31. **Numbers use tabular figures; a mono stack for every value.** Source: Shopstr dossier; `web/specs/2026-10-13-web-app-design.md`.
32. **Z-index budget of six named layers**: base, raised, sticky, overlay, modal, popover. Portal everything that overlays the page. Remember `transform`, `filter` and `opacity` create stacking contexts and trap children (relevant when GSAP pins and transforms). Source: V `Craft-Interaction/Sticky UI needs a z-index budget...md`; MS layer tokens (10, 15, 30, 50, 60, 65, 70, 80).
33. **Drawer over modal** whenever the user still needs the context behind. Source: V `Practice/Paco Coursey's transitions ship the drawer over the modal.md`.
34. **Copy rules**: sentence case, active voice, a CTA says what happens ("Save changes"), the toast repeats the verb ("Published"), errors name what, why, next, empty screens are invitations. Source: FD-P "More on writing in design".

### States

35. **Enumerate states before components**: empty, loading, skeleton, error, partial, offline, stale, permissioned-out, success. "No data" is never an empty state: headline, one primary action, one secondary link. Spinner for unknown shape, skeleton for known shape, never nested. Show a loader only after 300 ms to 1 s and keep stale content; no flash. Source: V `Craft-Interaction/Empty, loading, skeleton, error...md`; user `rules/engineering.md` rule 1.
36. **Wait UI scales with duration.** Under the flash threshold: nothing new. A few seconds: a one-line status that expands to a log. Parallel outputs: the indicator lives on each artifact. Minutes: take over the screen and teach, with real steps only. Never fabricate activity. For libraries.dev: under 2 s nothing, 2 s or more a thinking orb, over 3 s also a border beam. Source: V `AI-UX-Patterns/AI wait states scale with duration...md`; LIB decision rules.

---

## 2. Motion spec values

Three coexisting vocabularies exist. Recommendation at the bottom of this section.

### 2a. Obsidian-derived (the `motion-system` skill and vault `30 Resources/Obsidian motion system.md`)

| Token | Duration | Easing | Use |
|---|---|---|---|
| `--duration-instant` | 70 ms | n/a | icon opacity, colour shift, menu item hover |
| `--duration-fast` | 140 ms | n/a | THE WORKHORSE: hover, focus ring, border, shadow (about 60 percent of uses) |
| `--duration-moderate` | 300 ms | n/a | menus, popovers, tooltips, accordions, modal in |
| `--duration-slow` | 560 ms | n/a | full drawers, page transitions, large travel only |
| `--ease-smooth` | n/a | `cubic-bezier(0.45, 0.05, 0.55, 0.95)` | symmetric neutral default |
| `--ease-swing` | n/a | `cubic-bezier(0, 0.55, 0.45, 1)` | panels, drawers, anything sliding (max velocity at t=0) |
| `--ease-exit` | n/a | `cubic-bezier(0.65, 0.05, 0.36, 1)` | exits and dismissals |
| `--ease-jumpy` | n/a | `cubic-bezier(0.68, -0.55, 0.27, 1.55)` | playful only, overshoots both ends, use once |

### 2b. Ashutosh's later shipped tokens (Shopstr redesign, `D:\Coding\Shopstr Redesign\styles\design-system.css`)

Derived from 2a after learning that symmetric curves are too weak: at 30 percent elapsed `smooth` below has travelled 84 percent vs 19 percent for symmetric ease-in-out. Prefer this set for papersseum because the arena needs punchy, confident motion.

| Token | Duration | Easing | Use |
|---|---|---|---|
| `--ds-dur-instant` | 70 ms | n/a | micro-feedback, row hover, press |
| `--ds-dur-fast` | 140 ms | n/a | hover, focus, colour, most things |
| `--ds-dur-moderate` | 240 ms | n/a | entrances: menus, popovers, accordions (UI stays under 300 ms) |
| `--ds-dur-slow` | 420 ms | n/a | drawers, page-level, decorative reveals |
| `--ds-dur-loop` | 1.6 s | n/a | ambient loops only (skeleton sweep), outside the interaction scale |
| `--ds-ease-smooth` | n/a | `cubic-bezier(0.23, 1, 0.32, 1)` | strong ease-out, the default |
| `--ds-ease-swing` | n/a | `cubic-bezier(0.32, 0.72, 0, 1)` | iOS-like: panels, drawers, slides |
| `--ds-ease-move` | n/a | `cubic-bezier(0.77, 0, 0.175, 1)` | on-screen movement and morphing |
| `--ds-ease-exit` | n/a | `cubic-bezier(0.23, 1, 0.32, 1)` | exits: same strong ease-out, shorter |
| `--ds-ease-jumpy` | n/a | `cubic-bezier(0.68, -0.55, 0.27, 1.55)` | sticker pops only |
| `--ds-press-scale` | n/a | 0.96 | pressed state |

Shared by CSS, Framer Motion and GSAP; mirrored in `lib/motion.ts`. Rule: "NEVER use ease-in on UI".

### 2c. transitions.dev vocabulary (`skills/transitions-dev/SKILL.md`, "Motion tokens")

| Token | Value | Use |
|---|---|---|
| Stagger | 40 ms | per-item stagger offset |
| Micro | 80 ms | tooltip delay, shake segment, large stagger |
| Quick | 150 ms | modal close, dropdown close, text swap, tooltip appear |
| Fast | 250 ms | icon swap, dropdown open, modal open, tabs slide, page slide |
| Medium | 350 ms | panel close, toast close |
| Slow | 400 ms | panel open, skeleton reveal, input clear |
| Very slow | 500 ms | emphasis: badge appear, text reveal, success check |
| Smooth ease out | `cubic-bezier(0.22, 1, 0.36, 1)` | modal, dropdown, panel open and close, page slide, resize |
| Ease in out | `ease-in-out` | icon swap, text swap, text reveal, skeleton reveal |
| Ease out | `ease-out` | tooltip |
| Linear | `linear` | shimmer, skeleton pulse, spinner |
| Bouncy overshoot | `cubic-bezier(0.34, 1.36, 0.64, 1)` | badge pop |
| Strong bouncy | `cubic-bezier(0.34, 3.85, 0.64, 1)` | avatar-group hover-out return |

Distances: 4 px (text swap), 6 px / 8 px (shake), 8 px (page slide, badge), 12 px (text reveal), 30 px (check badge). Scales: 0.96 modal, 0.97 dropdown open, 0.98 tooltip open, 0.99 dropdown close. Blur: 2 px (panel reveal, icon swap, text swap, skeleton reveal, number pop-in), 3 px (page slide, text reveal), 8 px (success check).

### 2d. Other exact values worth keeping

| Item | Value | Source |
|---|---|---|
| Tooltip pop | 200 ms ease-in-out, scale 1 to 1.02 (20 percent) to 1.05 (40 percent) to 1, opacity 0 / 0.7 / 1 | MS `references/components.md` |
| Menu transform-origin | anchor edge; 300 ms `cubic-bezier(0.175, 0.885, 0.32, 1.1)`, `translateY(-8px) scale(0.97)` start, `backwards` fill | MS components |
| Modal in | 300 ms swing, `translateY(-8px) scale(0.98)` to rest, no overshoot; exit faster, `--duration-fast` with `ease-exit`; backdrop 140 ms | MS components |
| Drawer | `transform` 300 ms swing; backdrop fades faster than panel | MS components |
| Toast | 300 ms swing, `translateY(16px) scale(0.96)` to `scale(1.01)` at 60 percent to 1; stack stagger 40 to 60 ms | MS components |
| Toggle | track 140 ms smooth, thumb 140 ms swing; mark delayed 50 ms after container | MS components |
| Checkbox mark | `transform 0.15s`, `width 0.1s ease-in-out 0.05s` | MS components |
| Scene timing | fast 0.15 to 0.3 s (energy), medium 0.3 to 0.5 s (most content), slow 0.5 to 0.8 s (gravity), very slow 0.8 to 2.0 s (cinematic). Build 0 to 30 percent, breathe 30 to 70 percent, resolve 70 to 100 percent | HF `motion-principles.md` |
| Ken Burns on imagery | `scale 1` to `1.04` over the beat; perspective tilt `transformPerspective: 1200, rotationY: -8` | HF `motion-principles.md` |
| GSAP defaults | `gsap.defaults({ duration: 0.6, ease: "power2.out" })`; timeline `defaults: { duration: 0.5, ease: "power2.out" }` | G-core, G-tl |
| `gsap.quickTo` follower | `duration: 0.4, ease: "power3"` | G-perf |
| Reduced motion CSS | `animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important` | MS Step 3 (but see rule 20: preserve opacity fades instead of killing everything) |
| Spring starting point | Framer default stiffness 100, damping 10; adjust mass last | V spring note |
| Optimistic UI | under 100 ms p95 is theatre; 200 ms to 2 s is the sweet spot; error rate under 1 percent win, over 5 percent a lie | V `Craft-Interaction/Optimistic UI...md` |

**Recommendation (a judgment call, flagged as one):** adopt 2b as primitives (70 / 140 / 240 / 420 ms, 1.6 s loop, strong ease-out as default), keep 2c's blur and distance recipes for the CSS micro-interactions, and map GSAP onto the same numbers through a `lib/motion.ts` that exports `dur` in seconds and registers `CustomEase.create("smooth", "0.23,1,0.32,1")` and `"swing"`. The arena can add a separate "stage" ladder (0.8 to 2.0 s, HF "very slow") for cinematic moments, kept clearly outside the UI scale like `--ds-dur-loop`. Vault drift note: the vault journal said 70/140/300/560 on 2026-08-12 while committed Shopstr tokens are 70/140/240/420. The committed code wins.

---

## 3. GSAP and anime.js integration rules for React and Next

### Setup

1. `npm install gsap @gsap/react`. All plugins ship in the public `gsap` package, imported as `gsap/ScrollTrigger`, `gsap/SplitText`, `gsap/Flip`, `gsap/MorphSVGPlugin`, `gsap/DrawSVGPlugin`, `gsap/Draggable`, `gsap/InertiaPlugin`, `gsap/Observer`, `gsap/CustomEase`, `gsap/MotionPathPlugin`. Do not create `.npmrc` tokens or reference the private registry or Club GSAP. Source: G-plug "Licensing & Install".
2. Register once, at module top level in a single client-only `lib/gsap.ts`: `gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, Flip, ...)`. Never register inside a component body that re-renders. Source: G-react, G-plug "Registering Plugins".
3. Anything importing GSAP or anime.js lives behind a `"use client"` boundary. Never call `gsap.*` or `ScrollTrigger.*` during SSR. Lazy-load rarely used plugins (SplitText, MorphSVG) with dynamic import to protect initial JS. Source: G-react "Server-Side Rendering", G-frameworks "Nuxt 4" (lazy load).
4. Next.js 16 here has breaking changes: read `node_modules/next/dist/docs/` before writing routing or client-boundary code (`web/AGENTS.md`).

### React patterns

5. **Use `useGSAP()`, not `useEffect`.** Always pass `{ scope: containerRef }`; add `dependencies: [...]` and `revertOnUpdate: true` only when the animation must rebuild on a value change. Cleanup (reverting tweens and ScrollTriggers) is automatic. Source: G-react.
6. **Scope every selector.** No `gsap.to(".box")` outside a scope. Prefer refs for single targets and `gsap.utils.selector(scope)` for children. Source: G-react "Do Not", G-utils.
7. **Wrap post-mount callbacks in `contextSafe`.** Pointer and click handlers that create tweens must be created through the `contextSafe` argument from `useGSAP` and removed in the cleanup return, otherwise they leak and run on unmounted nodes. Source: G-react "Context-Safe Callbacks".
8. If `useGSAP` cannot be used: `gsap.context(() => {...}, scopeRef)` inside `useEffect` and `return () => ctx.revert()`. Source: G-react.
9. **Do not nest `gsap.context()` in `gsap.matchMedia()`.** matchMedia already creates one. Source: G-core.
10. Animate with GSAP's transform aliases (`x`, `y`, `xPercent`, `scale`, `rotation`, `rotationX/Y`), `autoAlpha` instead of `opacity` for hide/show (adds `visibility: hidden` and kills pointer events), `clearProps` when a CSS class must take over after. Camelcase CSS properties. Source: G-core.
11. **Don't fight React with GSAP on the same node.** GSAP writes inline `transform` and `opacity`; keep React `style` and Tailwind transform utilities off any element GSAP animates (this is the same bug class as Figma-motion "layout transforms vs motion transforms", `figma-implement-motion` Step 3). Separate parent (layout) and child (animated).
12. **Do not overlap conflicting transform tweens on one element**, and `from()` with `immediateRender: true` default can hide a target permanently when stacked; use `fromTo` or `immediateRender: false` on later tweens. Combine entrance and ambient into one tween or split across parent and child. Source: G-core "Do Not"; HF `motion-principles.md` "Load-Bearing GSAP Rules".
13. **Server-rendered HTML must not flash.** `from()` tweens in `useGSAP` run after hydration, so the first paint shows the final state, then snaps. Set the initial hidden state in CSS (guarded by `@media (prefers-reduced-motion: no-preference)`), or use `useGSAP` plus a `data-ready` class, or `gsap.set` in a layout effect. This is an inference from G-react and G-core `immediateRender`, not a quoted rule.

### Timelines

14. Prefer a timeline to chained `delay`s. Use the position parameter (`"<"`, `">"`, `"<0.2"`, `"+=0.5"`, labels via `addLabel`) and `defaults`. Nest master and child timelines for scenes. Timeline "duration" is determined by children, not set in the constructor. Source: G-tl.
15. **Arena choreography pattern**: one master timeline per match phase (deal, move, resolve), child timelines per bot, labels per phase so a replay scrubber can `tl.time()` / `tl.progress()` / `tl.tweenFromTo("intro","outro")`. Keep timelines deterministic (no random in tween creation) so replay seek is exact. Hyperframes warns iframes cannot be scrubbed; apply the same idea: render the arena in DOM/SVG/canvas you control, not an iframe. Source: G-tl; HF "No iframes".
16. For long-lived loops use a reused timeline and `paused: true`; reuse timelines, do not build a new one every frame. Source: G-perf.

### ScrollTrigger

17. `gsap.registerPlugin(ScrollTrigger)` once. Put ScrollTrigger on the **timeline or a top-level tween**, never on a child tween inside a timeline, and never nest triggered animations in a parent timeline. Source: G-st, G-tl.
18. **`scrub` XOR `toggleActions`.** If both are set, scrub wins. Numeric scrub (e.g. `scrub: 1`) smooths catch-up and is cheaper. Source: G-st, G-perf.
19. **Pin a wrapper, animate its children.** Do not animate the pinned element itself. `pin: true` promotes the element, pin only what needs it. `pinSpacing` stays true unless layout is handled separately. Source: G-st "Pinning", G-perf.
20. Fake horizontal scroll via `containerAnimation`: the horizontal tween must use `ease: "none"`; pinning and snapping are unavailable on containerAnimation triggers. Source: G-st.
21. Create ScrollTriggers top-to-bottom, or set `refreshPriority` so pin spacing refreshes in page order. Call `ScrollTrigger.refresh()` after fonts, images or content change layout; debounce; viewport resize is automatic (200 ms debounce). Source: G-st, G-perf.
22. `ScrollTrigger.batch()` with `interval` and `batchMax` for card grids and match lists (fewer triggers than one per element). Do not pass `trigger`, `animation`, `scrub`, `snap` or `toggleActions` into `batch`. Source: G-st.
23. No `markers: true` in production. Kill triggers on route change (`useGSAP` does this automatically; verify with `ScrollTrigger.getAll().length` after navigation). In the App Router, refresh after route transitions if page height changes.
24. ScrollSmoother or a third-party smooth scroller requires `ScrollTrigger.scrollerProxy` plus `ScrollTrigger.update` listener (see G-st). Hyperframes-style fixed pins can jitter on a separate scroll thread: try `pinType: "fixed"`. Decide on smooth scroll once; it affects every trigger.

### Performance

25. Animate `transform` and `opacity` only; `will-change: transform` only on elements that actually animate, never "just in case"; no blanket `force3D`. Source: G-perf.
26. `gsap.quickTo()` for pointer followers (bot eyes following the cursor, cursor glow). Reuse one tween, do not create per-event tweens. Source: G-perf.
27. Use `stagger` rather than many tweens with manual delays. Avoid hundreds of simultaneous tweens or triggers; test on a low-end device. Pause or kill off-screen animations; Bot avatar canvases already leave the shared RAF loop when scrolled offscreen. Source: G-perf, LIB 05.
28. **Replay-viewer cost note.** Constraints doc: a viewable replay is 137 KB of pre-drawn frames vs about 2 KB for raw actions, so prefer drawing arena state client-side from the 2 KB action log and animating it with GSAP/anime.js rather than shipping pre-drawn frames. Source: `web/specs/2026-10-15-constraints.md` section 1, row 1 and section 2.

### Plugin picks for the arena

| Need | Plugin | Notes (from G-plug) |
|---|---|---|
| Reorder leaderboard rows, expand cards, board state change | `Flip` | `Flip.getState(".item")` then change DOM then `Flip.from(state, { duration, ease })`; use `absolute: true` for lists, `nested: true` for nested transforms, `simple: true` for speed |
| Headline and rank reveals | `SplitText` | `SplitText.create(el, { type: "words, chars" })`; split only what you animate; `aria: "auto"` keeps screen readers working; `autoSplit: true` with animations created inside `onSplit()` (returned tween is reverted and synced); `mask: "lines"` for reveals; revert on unmount |
| Draw bot outlines, paths on the board | `DrawSVGPlugin` | element needs a visible stroke; prefer single-segment paths; `drawSVG: "0% 100%"` |
| Morph one bot shape to another (customiser) | `MorphSVGPlugin` | point counts need not match; `MorphSVGPlugin.convertToPath("circle, rect")`; `shapeIndex` to fix twisting |
| Pieces moving along arena tracks | `MotionPathPlugin` | |
| Draggable parts in the customiser, throwable cards | `Draggable` + `InertiaPlugin` | `type: "x,y"`, `bounds`, `inertia: true`; use contextSafe for callbacks |
| Gesture-driven scroll or swipe | `Observer` | |
| Scoreboard digits, decrypt-style text | `ScrambleTextPlugin`, `gsap.utils.snap/mapRange/interpolate` | G-utils |
| Do not ship | `GSDevTools` | dev only |

### anime.js (no skill exists; inferred rules, mark as unverified)

29. anime.js 4 is already in Ashutosh's Shopstr stack, so v4 (modular, `import { animate, stagger, createTimeline } from "animejs"`) is the version to assume. **Verify the v4 API through Context7 before writing code** (user rule `rules/context7.md`); do not trust v3 snippets.
30. Division of labour proposal: GSAP owns timelines, scroll, Flip, text splitting, SVG morph and drag. anime.js owns small self-contained effects (looping accents, SVG line draws, number counters, stagger grids of cells) that do not need scroll coupling. Never run both on one element and one property. Same cleanup discipline: every anime.js instance created in an effect must be paused or reverted in the cleanup return, and scoped to a ref.
31. Both engines read the same token numbers from `lib/motion.ts` (seconds for GSAP, milliseconds for anime.js) so the product keeps one tempo.

---

## 4. Anti-patterns to avoid ("AI slop" tells)

From plugin `frontend-design` (FD-P) unless noted.

**Palette and surface**
- Warm cream (near `#F4F1EA`) plus high-contrast serif plus terracotta accent (near `#D97757`).
- Near-black with a single acid green or vermilion accent. (Close to this brief: black and white plus accents. Avoid by having several accents, each with a job, and a non-default neutral.)
- Broadsheet layout: hairline rules, zero radius, dense newspaper columns.
- SaaS card kit: identical rounded cards, one radius everywhere, the same soft grey shadow `rgba(0,0,0,.1)`, gradient washes as decoration.
- Gradient text (`background-clip: text`), left-edge accent stripes on cards, cyan-on-dark, purple-to-blue gradients, neon accents (HF `house-style.md`).
- Pure `#000` or `#fff` as an unconsidered default (HF; see rule 26 for the conflict with the brief).
- Everything centred with equal weight; no lead for the eye (HF).
- Same-size card grids repeated (HF).

**Template chrome**
- Tracked-out ALL-CAPS eyebrow above every heading; meta strings joined with middle dots ("A · B · C"); labels built as "WORD fragment" with a spaced dash; "arrow" glyph appended to every link and button; tinted near-black `#0B0B0B` / `#111` standing in for black; monospace face for every small data label.
- Accenting a single word in a headline (italic, bold or colour). All-caps labels. Unnecessary labels above content. Numbered markers "01 / 02 / 03" when the content is not a sequence.
- Fade-and-slide-up entrance on every section and hover transitions on every card.
- Vault additions: eyebrow on every title; 14 same-weight 32 px grey boxes in a top bar (reduce, do not rearrange); bounding boxes around everything; copy nobody asked for (`Practice/Taste is editing...md`).

**Typography**
- Banned monoculture fonts (HF `typography.md`): Inter, Roboto, Open Sans, Noto Sans, Arimo, Lato, Source Sans, PT Sans, Nunito, Poppins, Outfit, Sora, Playfair Display, Cormorant Garamond, Bodoni Moda, EB Garamond, Cinzel, Prata, Syne. "Syne in particular is an instant AI design tell." Also Space Grotesk (FD-U: never converge on it). The scaffold currently uses Geist Sans and Geist Mono: fine for an app shell, but a "very visual" site wants one expressive display face. Embedded-and-not-banned picks from HF: Montserrat, Oswald, League Gothic, Archivo Black, Space Mono, IBM Plex Mono, JetBrains Mono, Source Code Pro. Fonts the vault already shipped under OFL: Archivo Black, Space Mono (Shopstr).
- Two sans-serifs paired. Instead cross the boundary (serif + sans, or sans + mono). One expressive font per scene, one recedes. Make weight contrast extreme (300 vs 900, not 400 vs 700). Pairing needs a stateable tension. Line length under 80 characters; serif body gets slightly more leading. Source: HF `typography.md`, FD-P.

**Motion**
- Same ease on every tween; same speed (0.4 to 0.5 s) everywhere; every element entering from `y: 30, opacity: 0`; same stagger every scene; ambient zoom on every scene; starting at `t=0`; crossfading everything (use hard cuts for disruption). Source: HF `motion-principles.md`.
- Ease-in on UI entrances (sluggish) or ease-out on exits (reluctant).
- Overshoot above 1.05, `jumpy` everywhere, growing from `scale(0.8)` instead of bulging from `scale(1)`.
- Duration above 300 ms on small elements; `transition: all`; animating layout properties; menus that appear with no `transform-origin`; hoverable tooltips (`pointer-events: none` fixes flicker loops).
- Bounce on a click-triggered static element. Heavy motion on frequently used UI (leaderboard rows people scan repeatedly): the expressive budget goes to the arena, empty states, onboarding and the mascot. Source: V `Craft-Motion/Once AI lifts...md`.
- Copy-pasting one snippet per element instead of one reusable animated component (`figma-implement-motion` Critical Rules 7).
- Stacked effects: never two libraries.dev effects on one element or neighbouring elements; liquid-metal elements share one colour per page and must be kept apart (LIB).
- A single pinned scroll with 10 scrub triggers and no reduced-motion plan.
- Inventing motion where the design has none ("do not fabricate motion", `figma-implement-motion` rule 5).

**Craft process**
- Overcooked interfaces from polishing every P3 (Andy Madrick in the vault taste note). Hide controls with no backend.
- Cloning a pattern casually (Perplexity-style key-press onboarding "fails unless animation, sound and copy are all excellent", vault `Once AI lifts...md`).
- Static decoratives. HF rule: decoratives need slow ambient motion, but only one shared loop per scene (rule 19). Pure solid `#000` backgrounds "read as nothing loaded": add glow, ghost type at 3 to 8 percent opacity, hairlines, grain.

---

## 5. Ideas for an arena game site and bot character customisation

### Arena stage

1. **The one memorable thing is the live arena board.** Everything else (leaderboard, match table, rules) stays quiet paper and ink so the five slot colours and the arena carry the page. Source: rule 3, rule 24.
2. **Replay as a scrubbable GSAP master timeline.** Phase labels per round, scrubber bound to `tl.progress()`, play, pause, 0.5x, 1x, 2x via `timeScale()`. The home page already loops a real recorded match (`web/public/home-replay.dat`, 137 KB). Reduced motion: stop looping, show a static frame with a play control (rule 20).
3. **Scoreboard digits** as tabular figures with a `snap`-based counter tween or number pop-in (TD 02: blurred slide 2 px, 250 ms, smooth ease out). Never animate the digits of a table people scan; only the focal score.
4. **Rank changes use Flip.** When Elo updates reorder the leaderboard, `Flip.from` with `absolute: true` and 240 to 420 ms strong ease-out, stagger 40 ms capped at 500 ms total, windowed to the first 20 rows (rule 16).
5. **Hit, elimination and win moments** are the expressive budget: a short hard cut or flash for an elimination (hard cut = disruption), a 0.8 to 2.0 s "stage" timeline for the winner (very slow = cinematic) with a success-check-style stroke draw (TD 10, 500 ms) in the winner's slot colour, then quiet.
6. **Slot colours as the multi-accent system.** Define the five as OKLCH primitives with semantic aliases (`--slot-0` to `--slot-4`, `--slot-0-ink`), a matching "on" token for text, and a ghost version for backgrounds at 3 to 8 percent. Add a sixth neutral accent for site-level actions so a bot colour never means "primary button". Colour is never the only carrier: always pair with a slot shape, number or the bot's character silhouette (the original spec already requires this).
7. **Card tilt** (TD 19, pointer-tracked tilt with glare) on the bot profile card only, bind `pointermove` to the flat outer wrapper not the tilting card (TD "Common mistakes"). Hover effects gated to fine pointers.
8. **Ghost typography and grain** as the background layer behind arena sections: oversized season name at 3 to 8 percent opacity drifting slowly, hairline grid, grain overlay (HF house style). One shared breathing loop per scene.
9. **Hairline isometric figures** for illustration (the `hairline-create` skill and vault note `Craft-Visual/Hairline figures are isometric line drawings that answer the pointer.md`): one object, one stroke weight, 2:1 isometric camera, does one thing when the pointer moves. Good for the "How ranking works" and "Getting started" pages instead of icons or stock 3D. Third-party skill, check its licence before shipping assets.
10. **Wait states for match processing.** Match queued: the card shows "Waiting" with the shimmer text effect (TD 15, linear, pure CSS) once past 300 ms to 1 s. Bot validation (seconds): one-line status expanding to a log (vault AI wait states). A match takes 40 s to about 2 min, so "minutes" rule applies: allow a takeover that teaches with real steps (what validation checks, what the engine is doing), never invented activity. The "Matches paused" banner (constraints doc P0) is an honest state; keep it text-first.
11. **Skeleton-then-reveal** for the leaderboard (TD 14: pulse then cross-fade with 2 px blur, 400 ms). Spinner never inside skeleton.
12. **Sound.** Optional, default off, a settings switch, outcome cues first (match finished, rank up, win), no hover cues. Synthesised via Web Audio recipes (Cuelume pattern: a data file of cue recipes, `press`, `success`, `error`, 17 cues in the reference lib) so there are no assets to license. Never the sole carrier of a state. Create a "sound MD" so later cues stay coherent.
13. **Command palette** (cmdk) for jump-to-bot, jump-to-match, with Escape closing; keyboard hints. Fits an arena site used by students repeatedly (vault keyboard-first note).
14. **Drawer over modal** for bot detail from the leaderboard so the ranking stays visible (rule 33).

### Bot characters and customiser

15. **`bot-avatars` (libraries.dev) is the existing, vetted option.** React `<BotAvatar type state size shading paused />`. Free `type`: `clover`, `flower`, `star`, `ghost`, `mech`, `circle`, `hexagon`, `square` (8 shapes, each with its own body colour). `state`: `default` (idle: looks around, blinks, an occasional full-turn jump) or `working` (hops, spins every third hop, smiles). `size`: 96, 64, 32 or any CSS length. `shading`: `fabric` (plush fur, default) or `plastic` (glossy). `paused`: freeze. Canvas 2D, no WebGL, no runtime deps, peer `react >= 18`, no `"use client"` ships so import it from a `"use client"` file. Cross-animates between states. Source: `skills/libraries-dev/references/05-bot-avatars.md`.
16. **Limits that matter for papersseum.** Hat, glasses, headphones, bowTie, accessoryColor, body colour, sleeping state, ten more body types, fur params and custom SVG `path` are **Pro only** (Studio at libraries.dev/studio; `npx libraries-dev skill --pro`, which the user runs, never the agent). Free tier cannot colour a bot with its slot colour. Decision for the user: (a) free `bot-avatars` for roster and profile and accept fixed body colours, (b) buy Pro for accessories and custom colour, (c) build own customiser (SVG or canvas). Flag as a coin flip: (c) costs the most but gives slot-colour control and fits a "customisable characters" brief.
17. **Own customiser: parts-based SVG with MorphSVG.** Authored base shapes with a shared point structure per part family (head, eyes, antenna, body, accessory slots). The mascot note gives the trade-off: SVG morphing is light and true to the drawing but limited to authored expressions (25 in the example), a shared 48-point structure and no rotation; procedural 3D (the armoriq-tools mascot builder in R3F, five characters) gives real rotation but is heavier and can feel "too mathematical"; the note's judgment: SVG is cheaper for a handful of states, 3D earns its weight only if rotation or many states are part of the idea. Source: `20 Areas/Content/A mascot works because a face is easier to relate to than a mark.md`. Keep three.js dev-only or lazy-loaded so it never hits the leaderboard bundle (armoriq-tools did this).
18. **Silhouette first.** A sphere with two pill eyes and no mouth keeps a clean silhouette from every angle; shapes, colours and expressions get added after. Low fidelity lets viewers project onto the bot ("cute morphism"). Design every bot to read as a distinct silhouette at 32 px, so the roster still tells bots apart without colour.
19. **Identity is stable.** Every bot gets a stable name, colour and icon for the whole season, not per-match labels (vault `Agentic-UI/Multi-agent handoff needs visible attribution.md`). A bot's customisation is derived from saved parts, plus a deterministic fallback from the bot name (the Blobatar idea: deterministic avatars from a string, about 3.7 KB) for bots whose owners never customise.
20. **Customiser interaction vocabulary.** Part picker as a sliding-tab segmented control (TD 16); preview swaps with icon-swap-style cross-fade (TD 09, 250 ms, 2 px blur); drag-to-rotate or drag-to-place accessories with Draggable plus spring on release (gesture = spring, rule 13); colour swatch from the slot palette with press scale 0.96; undo via keyboard. Wake-on-hover for roster rows (`state="working"` on `pointerenter`, from the libraries.dev recipe).
21. **State mapping for characters.** `running, streaming, pending, busy` to `working`; `idle, ready, online` to `default`; `offline, away, disabled` to `default` with `paused`. Drive from the real match and validation status, not timers. Avatar next to "Checking..." validation, working while a match plays, still in settings cards. Source: libraries.dev reference.
22. **Do not use `bot-avatars` for dense tables** with hundreds of rows animating at once (each visible avatar is a live canvas); use it for roster, header, picker and empty-state mascot; use a static SVG sprite of the same silhouette in the leaderboard rows. Reduced motion: the lib draws the still pose, but checks the media query at render, not live.
23. **Do not clip the hop.** The canvas draws 1.5x the `size` box; parents with `overflow: hidden` crop jumps; size with the `size` prop, not CSS width/height.
24. **Empty states are the mascot's job.** "No bots yet": a 96 px idle avatar, headline naming the value, one primary action (Upload your first bot), one secondary link (Read the rules). Source: vault empty-state note; libraries.dev.
25. **Border beam and thinking orbs** (other libraries.dev packages) fit the upload form: orb beside "Checking..." (2 s or more), beam on the upload card while validating (over 3 s); not on neighbouring elements (LIB).
26. **Other generative ideas** (`algorithmic-art`, `canvas-design`): both skills produce original p5.js or static art from a written "philosophy" with seeded randomness and craftsmanship framing. For papersseum the useful, transferable parts are (a) seeded generative variation so every bot's auto-generated pattern is reproducible from its name or seed, and (b) writing a one-paragraph visual philosophy for the site before building. Do not copy the algorithmic-art template's Anthropic branding or fixed viewer layout into the product. Pixel-art or flow-field backgrounds behind the arena are optional extras, subject to the "one memorable thing" rule.
27. **Awwwards-grade aspirations** (the earlier portfolio retro rebuild asked for "retro, grain, 3D, in-site game"; vault `10 Projects/portfolio/JOURNAL.md` 2026-10-12, dropped mid-write): the lesson is scope. Pick one or two signature moments, finish them, keep the rest plain.

---

## 6. Which skill to invoke at which build phase

| Phase | Invoke | Why and when |
|---|---|---|
| 0. Context | `vault-knowledge` (answers from his notes), `design-slice` (prior decisions) | Already summarised here. Use `design-slice` if starting a specific surface (arena, leaderboard, bot profile). `ctx` is not applicable: no papersseum project note exists in the vault; consider creating `10 Projects/papersseum/STATE.md` after the redesign starts. |
| 1. Direction | plugin `frontend-design:frontend-design` (process: plan, review, build, critique), user `frontend-design` (commit to an aesthetic extreme), `superpowers:brainstorming` | Write the token plan (4 to 6 hex, type roles, layout concept). Do it before code. Check the plan against section 4 for defaults. |
| 2. Wide exploration | `ship-slice` Phase 2 pattern, `web-artifacts-builder` for throwaway HTML, DialKit and Agentation (dev only; Agentation must never ship in a PR, `armorIQ-landing STATE.md`) | Five variants, pick survivors, in `/playground/*` inside the repo. |
| 3. Tokens | `motion-system` (install tokens, reduced motion, layer scale), `design-system` agent (token architecture, semantic vs primitive; makes recommendations only), `build-design-system` (empty repo, extract tokens), `theme-factory` only as a starting palette idea (its 10 themes are slide-oriented) | Create `lib/motion.ts` and CSS tokens (section 2 recommendation). Then colour tokens in OKLCH, type scale, grid, radii, six-layer z budget. |
| 4. UI micro-interactions | `transitions-dev` (21 CSS recipes with `_root.css`; map its values onto your tokens with `transitions refine`) | Dropdown, modal, tabs, tooltip, skeleton, shimmer, number pop-in, tilt, accordion, success check. Install verbatim, keep the reduced-motion guard. |
| 5. GSAP engine | `gsap-core`, `gsap-timeline`, `gsap-react`, `gsap-performance`, then `gsap-plugins` (Flip, SplitText, MorphSVG, DrawSVG, Draggable, Observer), `gsap-utils`, `gsap-scrolltrigger` | `gsap-react` first (setup and cleanup contract), then `gsap-timeline` for arena choreography, `gsap-scrolltrigger` for landing and rules pages. `gsap-frameworks` is not needed (Vue, Svelte, Nuxt only). |
| 6. anime.js | `context7` MCP (`resolve-library-id` for "animejs" v4) | No skill exists. Query docs before coding. |
| 7. Characters | `libraries-dev` (`libraries review`, `libraries apply`; read `references/05-bot-avatars.md` first; ask before installing; never run `npx libraries-dev skill --pro`), `hairline-create` for illustration figures, `algorithmic-art` and `canvas-design` for generative or poster assets, `figma:figma-shaders` and the Figma MCP only if shaders are wanted | Decide the free vs Pro vs custom customiser question first. |
| 8. Shaders and 3D | Paper-design shaders and R3F precedent from `armorIQ-landing` (Flow State page); `figma:figma-shaders` | No dedicated 3D or shader skill exists on disk beyond these. Keep WebGL light; libraries.dev: liquid metal and image run WebGL. |
| 9. Motion handoff from Figma, if used | `figma:figma-implement-motion` (uses `get_motion_context`, emits motion.dev code; adapt to GSAP), `figma:figma-use-motion` | Only if the design is authored in Figma; rule: do not fabricate motion where the design has none. |
| 10. Video or demo capture (optional) | `hyperframes-creative`, `hyperframes-animation`, `hyperframes-core` | For a promo or season video, not the site. Its web-sceptical rules (fill the frame, three layers per scene) are borrowed above only where they transfer. |
| 11. Critique and audit | `design-is` (claude-mem, Rams ten principles, 0 to 3 scorecard with evidence; verdict NEW, REFINE or REDESIGN; hands off a `/make-plan`), `ui-review` (13 criteria, severity ranking, probes), `a11y-enforcer` and `chrome-devtools-mcp:a11y-debugging` | Run `ui-review` on arena, leaderboard, upload and bot profile at each viewport and each theme. Criterion 13 ("it answers the hand") needs measured timelines, not screenshots. `design-is` scores #9 on bundle weight: initial JS under 100 KB, no idle animation, dark mode honoured and reduced motion respected scores 3, so heavy GSAP plus three must be code-split. |
| 12. Verify | Playwright or chrome-devtools MCP: load every page, read the console and network, screenshot each theme, test with reduced motion emulated (`browser_emulate_media`), run `chrome-devtools-mcp:debug-optimize-lcp` and a Lighthouse audit, `chrome-devtools-mcp:memory-leak-debugging` for GSAP cleanup | User global rules: visual work is not done until loaded and screenshotted. |
| 13. Ship | `armor-pr` only for `armoriq` repos (papersseum is not one); `superpowers:verification-before-completion`; follow CI to green (`rules/engineering.md` rule 3) | |
| 14. Copy | `unslop` on any marketing or docs prose, in voice per `D:\Claude\Writing\` | CLAUDE.md: all prose goes through `unslop`. Not for UI microcopy under 10 words. |

Skills that do not apply here: `armoriq-restyle` and `design-system-boss` (they target ArmorIQ aq-* tokens and shipped apps), `clone-website` and `extract-design` (only if borrowing a reference site's language), `framer` and `framer-code-components` (wrong stack), `react-native-best-practices`, `gsap-frameworks`.

---

## 7. Vault notes cited (all under `C:\Users\ashut\Vault\`)

- `20 Areas/Design Engineering/Craft-Motion/` (8 notes): Motion should carry state; Motion tokens are a language; Perceived performance rides three thresholds; Stagger is choreography; prefers-reduced-motion is a design decision; A spring bounces when the model requires momentum; Framer Motion is a design system for movement; Once AI lifts every product to seven out of ten.
- `20 Areas/Design Engineering/Craft-Visual/`: 4 or 8 pixel grid; modular type scale; OKLCH; contrast and hairlines; semantic tokens; clamp(); concentric radii; optical alignment; hairline figures; opacity tokens.
- `20 Areas/Design Engineering/Craft-Interaction/`: Empty, loading, skeleton, error; Cuelume sound; z-index budget; keyboard-first; optimistic UI; modal, drawer, popover, sheet.
- `20 Areas/Design Engineering/Practice/`: Taste is editing; Explore wide, refine narrow; Emil Kowalski's motion skill; Vercel Geist motion tokens; Paco Coursey's drawer over modal.
- `20 Areas/Design Engineering/AI-UX-Patterns/AI wait states scale with duration...md`; `Agentic-UI/Multi-agent handoff needs visible attribution.md`.
- `30 Resources/Obsidian motion system.md`; `20 Areas/Content/A mascot works because a face is easier to relate to than a mark.md`; `20 Areas/Bitcoin OSS/Shopstr design dossier.md`; `10 Projects/armoriq-landing/STATE.md`; `10 Projects/portfolio/JOURNAL.md`; `Master Skill.md` (skills index, "Frontend, design, motion").

Not found in the vault: any papersseum note, any anime.js note, any gamification or leaderboard design note (the only "leaderboard" hits are AI-benchmark notes in `20 Areas/AI Engineering/`), any "awwwards" guidance beyond the dropped portfolio rebuild.
