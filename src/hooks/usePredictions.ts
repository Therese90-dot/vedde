import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Translation } from '../lib/i18n';
import type { Prediction, SavePredictionResult } from '../types';

const STORAGE_KEY = 'tippekampen.predictions';

type PredictionRow = {
  id: string;
  match_id: string;
  user_id: string;
  home_score: number;
  away_score: number;
  points: number | null;
  created_at: string;
};

export function usePredictions(userId: string, useRemote: boolean, t: Translation) {
  const [predictions, setPredictions] = useState<Prediction[]>([]);

  const loadLocalPredictions = useCallback(() => {
    const rawPredictions = window.localStorage.getItem(STORAGE_KEY);
    if (!rawPredictions) {
      setPredictions([]);
      return;
    }

    try {
      setPredictions((JSON.parse(rawPredictions) as Prediction[]).filter((item) => item.userId === userId));
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
      setPredictions([]);
    }
  }, [userId]);

  useEffect(() => {
    if (!supabase || !useRemote) {
      loadLocalPredictions();
      return;
    }

    supabase
      .from('predictions')
      .select('*')
      .eq('user_id', userId)
      .then(({ data, error }) => {
        if (error) {
          console.error('[Predictions] Could not load predictions:', error);
        } else if (data) {
          setPredictions((data as PredictionRow[]).map(mapPredictionRow));
        }
      });
  }, [loadLocalPredictions, useRemote, userId]);

  const savePrediction = useCallback(
    async (
      matchId: string,
      homeScore: number,
      awayScore: number,
    ): Promise<SavePredictionResult> => {
      if (!userId || userId === 'guest') {
        return { ok: false, message: t.loginToPredict };
      }

      if (supabase && useRemote) {
        try {
          const { data, error } = await supabase
            .from('predictions')
            .upsert(
              {
                user_id: userId,
                match_id: matchId,
                home_score: homeScore,
                away_score: awayScore,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'user_id,match_id' },
            )
            .select()
            .single();

          if (error) {
            console.error('[Predictions] Save failed:', {
              message: error.message,
              details: error.details,
              hint: error.hint,
              code: error.code,
              matchId,
              userId,
            });
            return { ok: false, message: getPredictionErrorMessage(error.message, t) };
          }

          const savedPrediction = mapPredictionRow(data as PredictionRow);
          setPredictions((current) => [
            ...current.filter((prediction) => prediction.id !== savedPrediction.id),
            savedPrediction,
          ]);
          return { ok: true, message: t.predictionSaved };
        } catch (error) {
          console.error('[Predictions] Request failed:', error);
          return {
            ok: false,
            message:
              error instanceof Error
                ? error.message
                : t.supabaseGenericError,
          };
        }
      }

      const allPredictions = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]') as Prediction[];
      const existing = allPredictions.find(
        (prediction) => prediction.matchId === matchId && prediction.userId === userId,
      );
      const nextPrediction: Prediction = existing
        ? { ...existing, homeScore, awayScore, createdAt: new Date().toISOString() }
        : {
            id: crypto.randomUUID(),
            matchId,
            userId,
            homeScore,
            awayScore,
            points: null,
            createdAt: new Date().toISOString(),
          };
      const nextPredictions = existing
        ? allPredictions.map((prediction) =>
            prediction.id === existing.id ? nextPrediction : prediction,
          )
        : [...allPredictions, nextPrediction];

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextPredictions));
      setPredictions(nextPredictions.filter((prediction) => prediction.userId === userId));
      return { ok: true, message: t.predictionSavedLocal };
    },
    [t, useRemote, userId],
  );

  return useMemo(() => ({ predictions, savePrediction }), [predictions, savePrediction]);
}

function getPredictionErrorMessage(message: string, t: Translation) {
  const normalized = message.toLowerCase();

  if (normalized.includes('row-level security')) {
    return t.predictionRlsError;
  }

  if (normalized.includes('foreign key')) {
    return t.predictionFkError;
  }

  if (normalized.includes('duplicate')) {
    return t.predictionDuplicateError;
  }

  return message;
}

function mapPredictionRow(row: PredictionRow): Prediction {
  return {
    id: row.id,
    matchId: row.match_id,
    userId: row.user_id,
    homeScore: row.home_score,
    awayScore: row.away_score,
    points: row.points,
    createdAt: row.created_at,
  };
}
