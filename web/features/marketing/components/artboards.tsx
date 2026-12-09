import type { CSSProperties, ReactNode } from "react";
import { BotCharacter, type CharacterState } from "@/components/character/bot-character";
import { signatureColor } from "@/lib/character/for-bot";
import type { PosterBot, PosterRoster } from "@/features/marketing/roster";
import styles from "./artboards.module.css";

export type Tone = "light" | "dark";

export type ArtboardSpec = { id: string; label: string; width: number; height: number };

export const ARTBOARDS = [
  { id: "post", label: "Square post", width: 1080, height: 1080 },
  { id: "card", label: "Link card (OG, X)", width: 1200, height: 675 },
  { id: "story", label: "Story", width: 1080, height: 1920 },
  { id: "ladder", label: "Top five", width: 1080, height: 1350 },
  { id: "spotlight", label: "Number one", width: 1080, height: 1080 },
  { id: "header", label: "X header", width: 1500, height: 500 },
  { id: "rules", label: "How it plays", width: 1080, height: 1350 },
] as const satisfies readonly ArtboardSpec[];

export type ArtboardId = (typeof ARTBOARDS)[number]["id"];

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "papersseum.vercel.app").replace(/^https?:\/\//, "").replace(/\/$/, "");
const MARK: [number, number][] = [[1, 0], [0, 1], [2, 1], [1, 2]];

function Mark({ size }: { size: number }) {
  return (
    <svg className={styles.mark} viewBox="0 0 3 3" width={size} height={size} shapeRendering="crispEdges" aria-hidden>
      {MARK.map(([x, y]) => <rect key={`${x}${y}`} x={x} y={y} width={1} height={1} />)}
    </svg>
  );
}

function Lockup({ size = 28 }: { size?: number }) {
  return (
    <span className={styles.lockup} style={{ fontSize: size }}>
      <Mark size={Math.round(size * 0.9)} />
      Papersseum
    </span>
  );
}

function Bot({ bot, size, state = "idle" }: { bot: PosterBot; size: number; state?: CharacterState }) {
  return <BotCharacter genome={bot.genome} size={size} accent={signatureColor(bot.genome)} state={state} label={bot.name} />;
}

function Frame({ spec, tone, children, className }: { spec: ArtboardSpec; tone: Tone; children: ReactNode; className?: string }) {
  const style: CSSProperties = { width: spec.width, height: spec.height };
  return (
    <div className={`${styles.board} ${className ?? ""}`} data-tone={tone} data-artboard={spec.id} style={style}>
      {children}
    </div>
  );
}

const board = (tone: Tone) => (tone === "dark" ? "/board-dark.svg" : "/board-light.svg");
const fmt = (n: number) => n.toLocaleString("en-IN");

function Post({ roster, tone, spec }: Props) {
  return (
    <Frame spec={spec} tone={tone} className={styles.post}>
      <header className={styles.top}>
        <Lockup />
        <span className={styles.meta}>Season ladder · IIITDM Jabalpur</span>
      </header>
      <h2 className={styles.display}>Write a bot.<br />Take the board.</h2>
      <div className={styles.lineup}>
        {roster.bots.slice(0, 5).map((b) => (
          <figure key={b.name}>
            <Bot bot={b} size={144} />
            <figcaption>{b.name}</figcaption>
          </figure>
        ))}
      </div>
    </Frame>
  );
}

function Card({ roster, tone, spec }: Props) {
  return (
    <Frame spec={spec} tone={tone} className={styles.card}>
      <header className={styles.top}>
        <Lockup size={24} />
        <span className={styles.meta}>{SITE}</span>
      </header>
      <div className={styles.cardBody}>
        <p className={styles.lede}>Write a Python bot. Every 15 minutes it plays four others for territory, and Elo keeps the score.</p>
        <div className={styles.cardBots}>
          {roster.bots.slice(0, 4).map((b) => <Bot key={b.name} bot={b} size={96} />)}
        </div>
      </div>
      <h2 className={styles.word} aria-label="Papersseum">Papersseum</h2>
    </Frame>
  );
}

function Story({ roster, tone, spec }: Props) {
  const [hero, ...rest] = roster.bots;
  return (
    <Frame spec={spec} tone={tone} className={styles.story}>
      <header className={styles.top}>
        <Lockup size={32} />
      </header>
      <h2 className={styles.display}>Your bot plays while you sleep.</h2>
      <div className={styles.storyHero}>
        <Bot bot={hero} size={528} />
        <div className={styles.ground} />
        <p className={styles.storyName}><span>#{hero.rank}</span>{hero.name}</p>
      </div>
      <div className={styles.storyCrowd}>
        {rest.slice(0, 6).map((b) => <Bot key={b.name} bot={b} size={96} />)}
      </div>
      <footer className={styles.storyFoot}>
        <p>One Python file. A new match every 15 minutes. Every game replayable.</p>
        <span className={styles.pill}>{SITE}</span>
      </footer>
    </Frame>
  );
}

function Ladder({ roster, tone, spec }: Props) {
  return (
    <Frame spec={spec} tone={tone} className={styles.ladder}>
      <header className={styles.top}>
        <Lockup />
        <span className={styles.meta}>{fmt(roster.stats.matches)} matches played</span>
      </header>
      <h2 className={styles.display}>The top of the ladder.</h2>
      <ol className={styles.rows}>
        {roster.bots.slice(0, 5).map((b) => (
          <li key={b.name}>
            <span className={styles.rank}>{b.rank}</span>
            <Bot bot={b} size={96} state={b.rank === 1 ? "win" : "idle"} />
            <span className={styles.who}>
              <strong>{b.name}</strong>
              <em>{b.owner ?? "House bot"}</em>
            </span>
            <span className={styles.rating}>{fmt(b.rating)}</span>
          </li>
        ))}
      </ol>
      <footer className={styles.foot}>
        <span>Rating is TrueSkill, conservative.</span>
        <span>{SITE}/leaderboard</span>
      </footer>
    </Frame>
  );
}

function Spotlight({ roster, tone, spec }: Props) {
  const top = roster.bots[0];
  return (
    <Frame spec={spec} tone={tone} className={styles.spotlight}>
      <header className={styles.top}>
        <Lockup />
        <span className={styles.meta}>Top of the ladder</span>
      </header>
      <div className={styles.spotBody}>
        <span className={styles.bigRank}>#1</span>
        <Bot bot={top} size={360} state="win" />
      </div>
      <div className={styles.spotFoot}>
        <h2>{top.name}</h2>
        <dl>
          <div><dt>Rating</dt><dd>{fmt(top.rating)}</dd></div>
          <div><dt>Games</dt><dd>{fmt(top.games)}</dd></div>
          <div><dt>Built by</dt><dd>{top.owner ?? "House"}</dd></div>
        </dl>
      </div>
    </Frame>
  );
}

function Header({ roster, tone, spec }: Props) {
  return (
    <Frame spec={spec} tone={tone} className={styles.header}>
      <div className={styles.parade}>
        {roster.bots.slice(0, 12).map((b, i) => (
          <div key={b.name} style={{ marginBottom: (i % 3) * 18 }}>
            <Bot bot={b} size={96} />
          </div>
        ))}
      </div>
      <div className={styles.ground} />
      <p className={styles.headerLine}>Write a bot. Take the board.</p>
    </Frame>
  );
}

function Rules({ roster, tone, spec }: Props) {
  return (
    <Frame spec={spec} tone={tone} className={styles.rules}>
      <header className={styles.top}>
        <Lockup />
        <span className={styles.meta}>How it plays</span>
      </header>
      <div className={styles.rulesBoard}>
        <img src={board(tone)} width={640} height={640} alt="" />
      </div>
      <dl className={styles.triad}>
        <div><dt>5</dt><dd>bots on one board</dd></div>
        <div><dt>15</dt><dd>minutes between rounds</dd></div>
        <div><dt>{roster.stats.bots}</dt><dd>bots on the ladder</dd></div>
      </dl>
      <footer className={styles.foot}>
        <span>Claim the most territory. Don&apos;t crash.</span>
        <span>{SITE}</span>
      </footer>
    </Frame>
  );
}

type Props = { roster: PosterRoster; tone: Tone; spec: ArtboardSpec };

const RENDER: Record<ArtboardId, (p: Props) => ReactNode> = {
  post: Post,
  card: Card,
  story: Story,
  ladder: Ladder,
  spotlight: Spotlight,
  header: Header,
  rules: Rules,
};

export function Artboard({ id, ...props }: Omit<Props, "spec"> & { id: ArtboardId }) {
  const spec = ARTBOARDS.find((a) => a.id === id)!;
  const Render = RENDER[id];
  return <Render {...props} spec={spec} />;
}
