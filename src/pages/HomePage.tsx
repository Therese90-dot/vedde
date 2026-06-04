import { useMemo, useState } from 'react';
import { EmptyState } from '../components/EmptyState';
import { MatchCard } from '../components/MatchCard';
import type { Translation } from '../lib/i18n';
import type { Match, Prediction, SavePredictionResult } from '../types';

type HomePageProps = {
  favoriteTeamNames: string[];
  matches: Match[];
  predictions: Prediction[];
  onSavePrediction: (
    matchId: string,
    homeScore: number,
    awayScore: number,
  ) => Promise<SavePredictionResult>;
  onToggleFavoriteTeam: (teamName: string) => Promise<SavePredictionResult>;
  t: Translation;
};

export function HomePage({
  favoriteTeamNames,
  matches,
  predictions,
  onSavePrediction,
  onToggleFavoriteTeam,
  t,
}: HomePageProps) {
  const [showOnlyFavoriteTeams, setShowOnlyFavoriteTeams] = useState(false);
  const favoriteTeamSet = useMemo(() => new Set(favoriteTeamNames), [favoriteTeamNames]);
  const visibleMatches = useMemo(() => {
    if (!showOnlyFavoriteTeams) {
      return matches;
    }

    return matches.filter(
      (match) => favoriteTeamSet.has(match.homeTeam) || favoriteTeamSet.has(match.awayTeam),
    );
  }, [favoriteTeamSet, matches, showOnlyFavoriteTeams]);

  return (
    <section className="page-stack">
      <div className="page-header">
        <p>{t.homeKicker}</p>
        <h1>{t.homeTitle}</h1>
      </div>

      <div className="home-toolbar">
        <button
          className={showOnlyFavoriteTeams ? 'filter-chip active' : 'filter-chip'}
          onClick={() => setShowOnlyFavoriteTeams((current) => !current)}
          type="button"
        >
          {t.myTeams} ⭐
        </button>
        <span>{t.favoriteCount(favoriteTeamNames.length)}</span>
      </div>

      {showOnlyFavoriteTeams && visibleMatches.length === 0 && (
        <EmptyState
          title={t.noFavoriteMatchesTitle}
          text={t.noFavoriteMatchesText}
        />
      )}

      <div className="match-grid">
        {visibleMatches.map((match) => (
          <MatchCard
            favoriteTeamNames={favoriteTeamNames}
            key={match.id}
            match={match}
            onSavePrediction={onSavePrediction}
            onToggleFavoriteTeam={onToggleFavoriteTeam}
            prediction={predictions.find((prediction) => prediction.matchId === match.id)}
            t={t}
          />
        ))}
      </div>
    </section>
  );
}
