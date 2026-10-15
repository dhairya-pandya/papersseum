"use client";

import { useState } from "react";
import { BotCharacter, type CharacterState } from "@/components/character/bot-character";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import {
  DELETED_SEED,
  PART_COUNTS,
  PART_NAMES,
  genomeFromSeed,
  parseGenome,
  type BotGenome,
} from "@/lib/character/genome";
import styles from "./playground.module.css";

const STATES: readonly CharacterState[] = ["idle", "working", "win", "dead", "still"];
const SIZES = [96, 48, 24] as const;

// Edge names first (empty, long, emoji, non-Latin, house bots, deleted), then plain seeds up to 60.
const EDGE_SEEDS = ["", "a", "x".repeat(40), "Ω-bot", "🤖🤖", "snake_eater", "house_hunter", "house_random", DELETED_SEED];
const SEEDS = [...EDGE_SEEDS, ...Array.from({ length: 60 - EDGE_SEEDS.length }, (_, i) => `bot${i}`)];

const accentOf = (g: BotGenome) => `var(--slot-${g.signature})`;
const seedLabel = (s: string) => (s === "" ? "(empty)" : s);
const partsOf = (g: BotGenome) =>
  `${PART_NAMES.head[g.head]} · ${PART_NAMES.eyes[g.eyes]} · ${PART_NAMES.antenna[g.antenna]} · ${PART_NAMES.mouth[g.mouth]} · ${PART_NAMES.pattern[g.pattern]}`;

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

// parseGenome validates the ranges, so loose numbers in are fine.
function genomeOf(parts: Record<string, number>): BotGenome | null {
  return parseGenome({ v: 1, head: 0, eyes: 0, antenna: 1, mouth: 1, pattern: 0, signature: 1, ...parts });
}

type Matrix = {
  title: string;
  rows: { key: "head" | "eyes" | "antenna" | "mouth" | "pattern"; values: number[] };
  cols: { key: "head" | "eyes" | "antenna" | "mouth" | "pattern"; values: number[] };
  fixed: Record<string, number>;
};

const MATRICES: Matrix[] = [
  { title: "Head × pattern", rows: { key: "head", values: range(PART_COUNTS.head) }, cols: { key: "pattern", values: range(PART_COUNTS.pattern) }, fixed: { eyes: 0, antenna: 1, mouth: 1 } },
  { title: "Head × antenna", rows: { key: "head", values: range(PART_COUNTS.head) }, cols: { key: "antenna", values: range(PART_COUNTS.antenna) }, fixed: { eyes: 0, mouth: 1, pattern: 0 } },
  ...range(PART_COUNTS.pattern).map((pattern) => ({
    title: `Eyes × mouth, ${PART_NAMES.pattern[pattern]} pattern`,
    rows: { key: "eyes" as const, values: range(PART_COUNTS.eyes) },
    cols: { key: "mouth" as const, values: range(PART_COUNTS.mouth) },
    fixed: { head: 1, antenna: 0, pattern },
  })),
];

function Segmented<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={styles.segmented} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function CharactersPlayground() {
  const [state, setState] = useState<CharacterState>("idle");
  const [lookAt, setLookAt] = useState(false);
  const [run, setRun] = useState(0);
  const hero = genomeFromSeed("snake_eater");

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <p className="eyebrow">Playground · dev only</p>
        <h1>Characters</h1>
        <p className="muted small">
          Seeded 12×12 pixel bots. 60 seeds at 96, 48 and 24 px, every state, and part matrices at 24 px for the readability check.
        </p>
      </header>

      <div className={styles.controls}>
        <Segmented label="State" options={STATES} value={state} onChange={setState} />
        <label className={styles.check}>
          <input type="checkbox" checked={lookAt} onChange={(e) => setLookAt(e.target.checked)} />
          Eyes follow the pointer
        </label>
        <button type="button" className="btn-secondary" onClick={() => setRun((r) => r + 1)}>
          Replay animations
        </button>
        <ThemeToggle />
      </div>

      <section aria-labelledby="pg-states">
        <h2 id="pg-states">States</h2>
        <div className={styles.states}>
          {STATES.map((s) => (
            <figure key={`${s}-${run}`} className={styles.stateTile}>
              <div className={styles.stateRow}>
                {SIZES.map((size) => (
                  <BotCharacter key={size} genome={hero} size={size} accent={accentOf(hero)} state={s} label={`snake_eater, ${s}`} lookAt={lookAt} />
                ))}
              </div>
              <figcaption className="mono">{s}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      {SIZES.map((size) => (
        <section key={size} aria-labelledby={`pg-seeds-${size}`}>
          <h2 id={`pg-seeds-${size}`}>60 seeds at {size} px</h2>
          <div className={styles.seeds} data-size={size} key={`${state}-${run}`}>
            {SEEDS.map((seed) => {
              const g = genomeFromSeed(seed);
              return (
                <figure key={seed} className={styles.seed} title={`${seedLabel(seed)}: ${partsOf(g)}`}>
                  <BotCharacter genome={g} size={size} accent={accentOf(g)} state={state} label={seedLabel(seed)} lookAt={lookAt} />
                  {size > 24 && (
                    <figcaption>
                      <span className={styles.name}>{seedLabel(seed)}</span>
                      {size === 96 && <span className={styles.parts}>{partsOf(g)}</span>}
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        </section>
      ))}

      <section aria-labelledby="pg-parts">
        <h2 id="pg-parts">Part matrices at 24 px</h2>
        <div className={styles.matrices}>
          {MATRICES.map((m) => (
            <figure key={m.title} className={styles.matrix}>
              <figcaption className="small">{m.title}</figcaption>
              <table>
                <thead>
                  <tr>
                    <th />
                    {m.cols.values.map((c) => (
                      <th key={c} scope="col">{PART_NAMES[m.cols.key][c]}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {m.rows.values.map((r) => (
                    <tr key={r}>
                      <th scope="row">{PART_NAMES[m.rows.key][r]}</th>
                      {m.cols.values.map((c) => {
                        const g = genomeOf({ ...m.fixed, [m.rows.key]: r, [m.cols.key]: c });
                        return (
                          <td key={c}>
                            {g && (
                              <BotCharacter
                                key={`${state}-${run}`}
                                genome={g}
                                size={24}
                                accent={accentOf(g)}
                                state={state}
                                label={partsOf(g)}
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
