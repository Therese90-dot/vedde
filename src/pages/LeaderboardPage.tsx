import { EmptyState } from '../components/EmptyState';
import type { Translation } from '../lib/i18n';
import type { Group, LeaderboardRow, Prediction } from '../types';

type LeaderboardPageProps = {
  groups: Group[];
  predictions: Prediction[];
  displayName: string;
  userId: string;
  t: Translation;
};

export function LeaderboardPage({ groups, predictions, displayName, t, userId }: LeaderboardPageProps) {
  if (groups.length === 0) {
    return (
      <EmptyState
        title={t.noGroupTitle}
        text={t.noGroupText}
      />
    );
  }

  const rows: LeaderboardRow[] = [
    {
      userId,
      displayName,
      points: predictions.reduce((sum, prediction) => sum + (prediction.points ?? 0), 0),
      exactHits: predictions.filter((prediction) => prediction.points === 3).length,
    },
    { userId: 'demo-anna', displayName: 'Anna Angrep', points: 8, exactHits: 2 },
    { userId: 'demo-omar', displayName: 'Omar Offside', points: 6, exactHits: 1 },
    { userId: 'demo-lin', displayName: 'Lin Langskudd', points: 4, exactHits: 0 },
  ].sort((a, b) => b.points - a.points);

  return (
    <section className="page-stack">
      <div className="page-header">
        <p>{groups[0].name}</p>
        <h1>{t.leaderboard}</h1>
      </div>

      <div className="leaderboard">
        {rows.map((row, index) => (
          <article className={row.userId === userId ? 'leader-row current' : 'leader-row'} key={row.userId}>
            <span className="rank">{index + 1}</span>
            <div>
              <strong>{row.displayName}</strong>
              <span>{t.exactHits(row.exactHits)}</span>
            </div>
            <strong>
              {row.points} {t.pointsShort}
            </strong>
          </article>
        ))}
      </div>
    </section>
  );
}
