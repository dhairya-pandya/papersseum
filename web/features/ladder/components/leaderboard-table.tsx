import { BotTag } from "@/components/bot-tag";
import { LeaderboardPodium } from "@/features/ladder/components/leaderboard-podium";
import { elo } from "@/features/ladder/format";
import { getLeaderboard, getMyBot } from "@/features/ladder/queries";
import { getUserId } from "@/lib/supabase/server";
import styles from "./leaderboard-table.module.css";

// Under this many games a rating still moves a lot, so it's marked provisional (FigJam Rating stickies).
export const PROVISIONAL_GAMES = 10;

// The signed-in visitor's bot id, if any. A failed lookup only loses the highlight.
async function myBotId(): Promise<string | null> {
  const userId = await getUserId();
  if (!userId) return null;
  return (await getMyBot(userId).catch(() => null))?.id ?? null;
}

export async function LeaderboardTable({
  limit,
  compact = false,
  podium = false,
}: {
  limit?: number;
  compact?: boolean;
  podium?: boolean;
}) {
  const [rows, mine] = await Promise.all([getLeaderboard(limit), myBotId()]);
  if (rows.length === 0) return <p className="muted">No bots on the ladder yet.</p>;
  return (
    <>
    {podium && <LeaderboardPodium rows={rows} />}
    <div className="table-scroll">
      <table className="table">
        <thead>
          <tr>
            <th style={{ width: 40 }}>#</th>
            <th>Bot</th>
            {!compact && <th>Owner</th>}
            <th className="num">Rating</th>
            {!compact && <th className="num">Elo</th>}
            {!compact && <th className="num">±</th>}
            <th className="num">Games</th>
            {!compact && <th className="num">Version</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.botId} className={styles.row} data-mine={r.botId === mine || undefined} data-unrated={r.games === 0 || undefined}>
              <td className="rank-cell">{r.games === 0 ? "-" : r.rank}</td>
              <td>
                <span className={styles.bot}>
                  <BotTag name={r.name} />
                  {r.botId === mine && <span className={styles.you}>you</span>}
                </span>
              </td>
              {!compact && <td className="muted">{r.isHouse ? "house bot" : r.owner}</td>}
              <td className="num">
                {r.games === 0 ? (
                  <span className={styles.unrated}>Not rated yet</span>
                ) : (
                  <>
                    <b>{elo(r.rating)}</b>
                    {r.games < PROVISIONAL_GAMES && (
                      <abbr className={styles.provisional} title={`Provisional: under ${PROVISIONAL_GAMES} games, so it can still move a lot`}>
                        P
                      </abbr>
                    )}
                  </>
                )}
              </td>
              {!compact && <td className="num">{r.games === 0 ? <span className="muted">-</span> : elo(r.elo)}</td>}
              {!compact && <td className="num muted">{r.games === 0 ? "-" : elo(r.sigma)}</td>}
              <td className="num">{r.games}</td>
              {!compact && <td className="num muted">{r.version ? `v${r.version}` : "none"}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}
