import { getLadderStats, getLeaderboard } from "@/features/ladder/queries";
import { characterFor } from "@/lib/character/for-bot";
import type { BotGenome } from "@/lib/character/genome";

export type PosterBot = {
  name: string;
  owner: string | null;
  rank: number;
  rating: number;
  games: number;
  genome: BotGenome;
};

export type PosterRoster = {
  bots: PosterBot[];
  stats: { bots: number; matches: number };
  /** True when the ladder could not be read and the names below are stand-ins. */
  sample: boolean;
};

const SAMPLE = ["greedy-gus", "spiral", "wallhugger", "territorial", "zigzag", "the-cartographer", "nibbler", "loop-de-loop", "edgelord", "patience", "boxer", "slowpoke"];

function sample(): PosterRoster {
  const bots = SAMPLE.map((name, i) => ({
    name,
    owner: null,
    rank: i + 1,
    rating: Math.round(1640 - i * 37.5),
    games: 420 - i * 21,
    genome: characterFor({ name }),
  }));
  return { bots, stats: { bots: 48, matches: 12960 }, sample: true };
}

// The real ladder when it can be read, otherwise seeded stand-ins so every artboard still composes.
export async function getPosterRoster(): Promise<PosterRoster> {
  try {
    const [rows, stats] = await Promise.all([getLeaderboard(24), getLadderStats()]);
    if (rows.length < 5) return sample();
    const bots = rows.map((r) => ({
      name: r.name,
      owner: r.owner,
      rank: r.rank,
      rating: Math.round(r.rating),
      games: r.games,
      genome: characterFor(r),
    }));
    return { bots, stats, sample: false };
  } catch {
    return sample();
  }
}
