import { OUTSIDE, headsAt, type Replay } from "@/lib/replay-format";

export type ArenaEvent = { frame: number; kind: "death" | "capture"; slot: number; cells?: number };

const NONE = 15;
export const CAPTURE_MIN_CELLS = 20;

// Events derived from the recording alone: a head leaving the board is a death,
// and a jump of CAPTURE_MIN_CELLS or more owned cells in one frame is a capture.
export function eventsFrom(replay: Replay): ArenaEvent[] {
  const out: ArenaEvent[] = [];
  const owned = new Int32Array(replay.players);
  const cells = replay.initial.slice();
  for (const v of cells) if (v !== OUTSIDE && (v & 15) !== NONE && (v & 15) < replay.players) owned[v & 15]++;
  let prevHeads = headsAt(replay, 0);
  for (let f = 1; f < replay.frames; f++) {
    const before = owned.slice();
    for (let k = replay.diffStart[f]; k < replay.diffStart[f + 1]; k++) {
      const i = replay.diffIndex[k];
      const was = cells[i];
      const now = replay.diffValue[k];
      if (was !== OUTSIDE && (was & 15) < replay.players) owned[was & 15]--;
      if (now !== OUTSIDE && (now & 15) < replay.players) owned[now & 15]++;
      cells[i] = now;
    }
    const heads = headsAt(replay, f);
    for (let p = 0; p < replay.players; p++) {
      if (prevHeads[p] && !heads[p]) out.push({ frame: f, kind: "death", slot: p });
      const gained = owned[p] - before[p];
      if (gained >= CAPTURE_MIN_CELLS) out.push({ frame: f, kind: "capture", slot: p, cells: gained });
    }
    prevHeads = heads;
  }
  return out;
}
