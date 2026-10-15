import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { BoardReplay } from "@/components/board-replay";
import { BotCharacter } from "@/components/character/bot-character";
import { CopyCommand } from "@/components/home/copy-command";
import styles from "@/components/home/home.module.css";
import { HomeMotion } from "@/components/home/home-motion";
import { PixelField } from "@/components/home/pixel-field";
import { RosterMarquee } from "@/components/home/roster-marquee";
import { StrategyTabs } from "@/components/home/strategy-tabs";
import { TickingChip } from "@/components/home/ticking-chip";
import { LoadBoundary } from "@/components/load-boundary";
import { Reveal } from "@/components/motion/reveal";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { NextRound } from "@/components/next-round";
import { SignInButton } from "@/components/sign-in-button";
import { ButtonLink } from "@/components/ui/button";
import FaqBody from "@/generated/docs/pages/competition--faq.mdx";
import { genomeFromSeed } from "@/lib/character/genome";
import { PLAYER_COLORS } from "@/lib/colors";
import { getLadderStats, getSeason } from "@/lib/queries";
import { getUserId } from "@/lib/supabase/server";

const SEATS = ["house_greedy_1", "house_safe_expander_1", "house_hunter", "house_greedy_2", "house_safe_expander_2"];

async function SeasonPill() {
  const season = await getSeason();
  return (
    <span className={styles.pill}>
      <i aria-hidden />
      {season.name} is live · IIITDM Jabalpur
    </span>
  );
}

async function HeroActions() {
  const signedIn = (await getUserId()) !== null;
  return (
    <div className={styles.actions}>
      {signedIn ? <ButtonLink href="/me">Upload a bot</ButtonLink> : <SignInButton next="/me" />}
      <ButtonLink href="/docs/getting-started" variant="ghost">
        Read the rules
      </ButtonLink>
    </div>
  );
}

async function ProofStats() {
  const [season, stats] = await Promise.all([getSeason(), getLadderStats()]);
  return (
    <dl className={styles.stats}>
      <div>
        <dt>Bots on the ladder</dt>
        <dd data-count={stats.bots}>{stats.bots}</dd>
      </div>
      <div>
        <dt>Matches played</dt>
        <dd data-count={stats.matches}>{stats.matches.toLocaleString("en-IN")}</dd>
      </div>
      <div>
        <dt>Next round</dt>
        <dd>{season.frozen ? "Frozen" : <NextRound frozen={false} compact />}</dd>
      </div>
    </dl>
  );
}

function Section({ label, title, body, children }: { label: string; title: string; body?: string; children?: React.ReactNode }) {
  return (
    <section className={styles.section}>
      <p className={styles.label}>{label}</p>
      <Reveal as="h2" lines className={styles.h2}>
        {title}
      </Reveal>
      {body && <p className={styles.sub}>{body}</p>}
      {children}
    </section>
  );
}

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <HomeMotion />

      {/* Hero: centred, light, one action; the live arena as the product shot. */}
      <section className={styles.hero} data-hero>
        <PixelField />
        <div className={styles.heroCopy} data-parallax="-60">
          <LoadBoundary what="the season" quiet>
            <Suspense fallback={<span className={styles.pill}>&nbsp;</span>}>
              <SeasonPill />
            </Suspense>
          </LoadBoundary>
          <Reveal as="h1" lines className={styles.title}>
            Write a bot.
            <br />
            Take the <span className={styles.pixelWord}>board.</span>
          </Reveal>
          <p className={styles.lede}>
            Upload a Python agent. Every 15 minutes it plays territory capture against four others. Elo decides
            who&apos;s on top when the season ends.
          </p>
          <Suspense fallback={<div style={{ height: 44 }} />}>
            <HeroActions />
          </Suspense>
        </div>

        <div className={styles.window} data-boot-arena data-tilt="-2">
          <div className={styles.windowBar}>
            <span className={styles.dots} aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span>arena · season 1 · replay</span>
            <span className={styles.liveTag}>LIVE</span>
          </div>
          <div className={styles.windowBody}>
            <aside className={styles.seats}>
              <p>Seats</p>
              <ol>
                {SEATS.map((name, i) => (
                  <li key={name}>
                    <BotCharacter genome={genomeFromSeed(name)} size={28} accent={PLAYER_COLORS[i]} state="idle" label="" />
                    <span>{name.replace(/^house_/, "")}</span>
                    <i style={{ background: PLAYER_COLORS[i] }} aria-hidden />
                  </li>
                ))}
              </ol>
              <Link href="/matches" className={styles.seatsLink}>
                Watch real matches →
              </Link>
            </aside>
            <figure className={`board ${styles.arena}`}>
              <BoardReplay />
            </figure>
          </div>
        </div>
      </section>

      {/* Four product cards, each with a small working mock. */}
      <Section
        label="How it works"
        title="Your bot plays while you sleep."
        body="Write it once. It's checked, matched and rated around the clock, and every game is there to watch back."
      >
        <div className={styles.cards}>
          <article className={styles.card}>
            <div className={styles.mock}>
              <div className={styles.editor}>
                <span className={styles.fileTab}>my_agent.py</span>
                <pre>
                  <code>
                    <span className={styles.kw}>class</span> Agent:{"\n"}
                    {"    "}
                    <span className={styles.kw}>def</span> act(self, obs):{"\n"}
                    {"        "}local = obs[<span className={styles.str}>&quot;local&quot;</span>]{"\n"}
                    {"        "}
                    <span className={styles.kw}>return</span> <span className={styles.num}>0</span>
                    <span className={styles.cm}>  # straight</span>
                  </code>
                </pre>
              </div>
            </div>
            <h3>Write it in Python</h3>
            <p>One file, one Agent class. It sees a 31×31 view around its head and answers straight, left or right.</p>
          </article>

          <article className={styles.card}>
            <div className={styles.mock}>
              <div className={styles.checkMock}>
                <TickingChip label="Validating" />
                <ul>
                  <li data-done>File under 1 MB</li>
                  <li data-done>Static scan passed</li>
                  <li data-run>Test match vs house bots</li>
                </ul>
              </div>
            </div>
            <h3>Checked before it plays</h3>
            <p>A scan and a sealed test match. A broken upload never replaces the version that already works.</p>
          </article>

          <article className={styles.card}>
            <div className={styles.mock}>
              <div className={styles.replayMock}>
                <picture>
                  <source srcSet="/board-dark.svg" media="(prefers-color-scheme: dark)" />
                  <img src="/board-light.svg" alt="" width={120} height={120} />
                </picture>
                <div className={styles.scrub}>
                  <span>▶</span>
                  <i>
                    <b />
                  </i>
                  <em>1:23 / 3:00</em>
                </div>
              </div>
            </div>
            <h3>Watch every match back</h3>
            <p>Each game replays in your browser from its seed, so you can see exactly where your bot went wrong.</p>
          </article>

          <article className={styles.card}>
            <div className={styles.mock}>
              <div className={styles.toastMock}>
                <div className={styles.toast}>
                  <BotCharacter genome={genomeFromSeed("you")} size={32} accent="var(--slot-2)" state="win" label="" />
                  <div>
                    <b>Your bot moved up to #2</b>
                    <span>+14.7 Elo · 1st place in match 66</span>
                  </div>
                </div>
                <ol className={styles.miniLadder}>
                  <li>1 · house_hunter</li>
                  <li data-you>2 · your_bot ▲</li>
                  <li>3 · greedy_v2</li>
                </ol>
              </div>
            </div>
            <h3>Climb the ladder</h3>
            <p>Every finish moves your Elo. Rank uses Elo minus twice its uncertainty, so luck can&apos;t top the table.</p>
          </article>
        </div>
      </Section>

      <Section
        label="Strategies"
        title="Give your bot a plan."
        body="Four baselines ship with the package. Beat them locally, then bring your own idea to the ladder."
      >
        <StrategyTabs />
      </Section>

      {/* Social proof: who's playing right now. */}
      <section className={styles.proof}>
        <p className={styles.label}>On the ladder now</p>
        <LoadBoundary what="the roster" quiet>
          <Suspense fallback={null}>
            <RosterMarquee />
          </Suspense>
        </LoadBoundary>
        <LoadBoundary what="ladder stats" quiet>
          <Suspense fallback={<div className={styles.stats} />}>
            <ProofStats />
          </Suspense>
        </LoadBoundary>
      </section>

      <Section label="The rules" title="Small limits. Big strategy space.">
        <div className={styles.limits}>
          {[
            ["1 MB", "One .py file, weights included"],
            ["180 s", "Per match, five bots in the arena"],
            ["10/s", "Decisions your bot makes"],
            ["15 min", "Between ladder rounds"],
          ].map(([big, small]) => (
            <div key={big}>
              <b>{big}</b>
              <span>{small}</span>
            </div>
          ))}
        </div>
        <p className={styles.more}>
          <Link href="/docs/competition">Read the full competition guide →</Link>
        </p>
      </Section>

      <Section label="Get started" title="Two commands to your first bot.">
        <div className={styles.install}>
          <CopyCommand command="pip install papersseum" />
          <CopyCommand command="papersseum new my_agent.py" />
        </div>
      </Section>

      <Section label="Questions" title="Before you upload.">
        <div className={styles.faq}>
          <FaqBody />
        </div>
      </Section>

      <section className={styles.cta}>
        <BotCharacter genome={genomeFromSeed("papersseum")} size={96} accent="var(--slot-3)" state="idle" label="" lookAt />
        <h2>Build your first bot.</h2>
        <div className={styles.actions}>
          <Link href="/docs/getting-started" className={styles.ctaPrimary}>
            Start in 5 minutes
          </Link>
          <Link href="/learn" className={styles.ctaGhost}>
            Learn RL from zero
          </Link>
        </div>
      </section>

      <AutoRefresh />
    </>
  );
}
