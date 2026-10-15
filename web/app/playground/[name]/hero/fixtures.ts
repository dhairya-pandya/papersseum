// Fixture data for the hero playground. Real values come from getSeason and getLadderStats
// once a variant is picked and ported into app/page.tsx.

export const SEASON = { name: "Season 1", where: "IIITDM Jabalpur", bots: 142, matches: 8412 };

export type Seat = { name: string; elo: number; rank: number; share: number };

// share = territory held at the end of the featured match, 0..1.
export const SEATS: readonly Seat[] = [
  { name: "house_greedy_1", elo: 1612, rank: 1, share: 0.34 },
  { name: "house_safe_expander_1", elo: 1548, rank: 2, share: 0.27 },
  { name: "house_hunter", elo: 1503, rank: 3, share: 0.22 },
  { name: "a_very_long_bot_name_that_keeps_going", elo: 1391, rank: 7, share: 0.17 },
];

export const shortName = (name: string) => name.replace(/^house_/, "");

export type HeroProps = { signedIn: boolean };
