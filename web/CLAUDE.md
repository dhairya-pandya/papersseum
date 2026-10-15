# Papersseum web: design rules

These apply to every page and component in `web/`. They come from the product designer's reviews; follow them without being asked.

## Separation and emphasis

- No gradients and no shadows to separate, elevate or highlight anything. That covers `box-shadow`, `drop-shadow`, `text-shadow`, gradient fills, gradient overlays and fade-outs, on cards, rows, buttons, hover states, chips and bands.
- Separate with borders: 1px `var(--rule)` or `var(--rule-soft)`, or `var(--text)` for a strong rule.
- Highlight with colour: the tokens, the slot colours `--slot-0..4`, or a flat `color-mix()` fill.
- Pixel art and data graphics (the board, territory bars, diagrams) use flat slot colours.

## Type

- Geist at weights 300, 400 and 500 only. Nothing bolder.
- Geist Pixel Square (`--font-pixel`) for accents and numbers; Geist Mono (`--mono`) for labels and code.

## Copy

- No em dashes or en dashes anywhere, in copy, code or comments.
- Short, plain sentences. Only text that gives the user something; cut labels and captions that repeat what is already visible.

## Checks

- Every visual change is loaded in the browser and checked in light and dark, and at a phone width.
- Motion uses the `--dur-*` and `--ease-*` tokens and has a `prefers-reduced-motion` fallback.
