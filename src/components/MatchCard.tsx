import { Clock, MapPin, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Translation } from '../lib/i18n';
import type { Match, Prediction, SavePredictionResult } from '../types';

type MatchCardProps = {
  favoriteTeamNames: string[];
  match: Match;
  prediction?: Prediction;
  onSavePrediction: (
    matchId: string,
    homeScore: number,
    awayScore: number,
  ) => Promise<SavePredictionResult>;
  onToggleFavoriteTeam: (teamName: string) => Promise<SavePredictionResult>;
  t: Translation;
};

export function MatchCard({
  favoriteTeamNames,
  match,
  prediction,
  onSavePrediction,
  onToggleFavoriteTeam,
  t,
}: MatchCardProps) {
  const [homeScore, setHomeScore] = useState(prediction?.homeScore ?? 0);
  const [awayScore, setAwayScore] = useState(prediction?.awayScore ?? 0);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusKind, setStatusKind] = useState<'success' | 'error'>('success');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setHomeScore(prediction?.homeScore ?? 0);
    setAwayScore(prediction?.awayScore ?? 0);
  }, [prediction?.awayScore, prediction?.homeScore]);

  const favoriteTeamSet = useMemo(() => new Set(favoriteTeamNames), [favoriteTeamNames]);
  const kickoff = useMemo(
    () =>
      new Intl.DateTimeFormat(t.locale, {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(match.kickoffTime)),
    [match.kickoffTime, t.locale],
  );

  const isLocked = new Date(match.kickoffTime).getTime() <= Date.now();

  async function savePrediction() {
    setIsSaving(true);
    setStatusMessage('');
    const result = await onSavePrediction(match.id, homeScore, awayScore);
    setStatusKind(result.ok ? 'success' : 'error');
    setStatusMessage(result.message);
    setIsSaving(false);
  }

  async function toggleFavoriteTeam(teamName: string) {
    const result = await onToggleFavoriteTeam(teamName);
    setStatusKind(result.ok ? 'success' : 'error');
    setStatusMessage(result.message);
  }

  return (
    <article className="match-card" data-badge={t.lockInBadge}>
      <div className="match-meta">
        <span>
          {t.matchNumber} {match.matchNumber || '-'} · {match.groupName ?? match.stage}
        </span>
        <span className={isLocked ? 'locked' : 'open'}>{isLocked ? t.locked : t.open}</span>
      </div>

      <div className="teams">
        <Team
          isFavorite={favoriteTeamSet.has(match.homeTeam)}
          name={match.homeTeam}
          onToggleFavorite={toggleFavoriteTeam}
          t={t}
        />
        <span className="versus">{t.versus}</span>
        <Team
          isFavorite={favoriteTeamSet.has(match.awayTeam)}
          name={match.awayTeam}
          onToggleFavorite={toggleFavoriteTeam}
          t={t}
        />
      </div>

      <div className="match-details">
        <span>
          <Clock size={16} aria-hidden="true" />
          {kickoff}
        </span>
        <span>
          <MapPin size={16} aria-hidden="true" />
          {match.venue}
          {match.city ? `, ${match.city}` : ''}
        </span>
      </div>

      <div className="prediction-row">
        <ScoreInput
          disabled={isLocked || isSaving}
          label={match.homeTeam}
          value={homeScore}
          onChange={setHomeScore}
        />
        <span className="score-divider">-</span>
        <ScoreInput
          disabled={isLocked || isSaving}
          label={match.awayTeam}
          value={awayScore}
          onChange={setAwayScore}
        />
      </div>

      {statusMessage && <p className={`save-message ${statusKind}`}>{statusMessage}</p>}

      <button
        className="primary-button"
        disabled={isLocked || isSaving}
        onClick={savePrediction}
        type="button"
      >
        {isSaving ? t.saving : prediction ? t.updatePrediction : t.savePrediction}
      </button>
    </article>
  );
}

function Team({
  isFavorite,
  name,
  onToggleFavorite,
  t,
}: {
  isFavorite: boolean;
  name: string;
  onToggleFavorite: (teamName: string) => void;
  t: Translation;
}) {
  return (
    <div className="team">
      <button
        aria-label={isFavorite ? t.removeFavoriteLabel(name) : t.addFavoriteLabel(name)}
        className={isFavorite ? 'favorite-team active' : 'favorite-team'}
        onClick={() => onToggleFavorite(name)}
        type="button"
      >
        <Star aria-hidden="true" fill={isFavorite ? 'currentColor' : 'none'} size={17} />
        {t.favoriteTeam}
      </button>
      <span className="flag">{initials(name)}</span>
      <strong>{name}</strong>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
}

function ScoreInput({
  disabled,
  label,
  value,
  onChange,
}: {
  disabled: boolean;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="score-input">
      <span>{label}</span>
      <input
        disabled={disabled}
        inputMode="numeric"
        min={0}
        max={15}
        onChange={(event) => onChange(Number(event.target.value))}
        type="number"
        value={value}
      />
    </label>
  );
}
