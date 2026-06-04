import { EmptyState } from '../components/EmptyState';
import type { Translation } from '../lib/i18n';
import type { Match, Prediction } from '../types';

type MyPredictionsPageProps = {
  matches: Match[];
  predictions: Prediction[];
  t: Translation;
};

export function MyPredictionsPage({ matches, predictions, t }: MyPredictionsPageProps) {
  if (predictions.length === 0) {
    return (
      <EmptyState
        title={t.noPredictionsTitle}
        text={t.noPredictionsText}
      />
    );
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <p>{t.yourPicks}</p>
        <h1>{t.navPredictions}</h1>
      </div>

      <div className="simple-list">
        {predictions.map((prediction) => {
          const match = matches.find((candidate) => candidate.id === prediction.matchId);
          if (!match) {
            return null;
          }

          return (
            <article className="prediction-card" key={prediction.id}>
              <div>
                <strong>
                  {match.homeTeam} - {match.awayTeam}
                </strong>
                <span>{match.stage}</span>
              </div>
              <div className="prediction-score">
                {prediction.homeScore} - {prediction.awayScore}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
