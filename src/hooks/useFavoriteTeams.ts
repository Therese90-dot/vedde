import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Translation } from '../lib/i18n';
import type { FavoriteTeam } from '../types';

const STORAGE_KEY = 'tippekampen.favoriteTeams';

type FavoriteTeamRow = {
  id: string;
  user_id: string;
  team_name: string;
  created_at: string;
};

export function useFavoriteTeams(userId: string, useRemote: boolean, t: Translation) {
  const [favoriteTeams, setFavoriteTeams] = useState<FavoriteTeam[]>([]);

  const loadLocalFavorites = useCallback(() => {
    const storedFavorites = window.localStorage.getItem(STORAGE_KEY);
    const allFavorites = storedFavorites ? (JSON.parse(storedFavorites) as FavoriteTeam[]) : [];
    setFavoriteTeams(allFavorites.filter((favorite) => favorite.userId === userId));
  }, [userId]);

  useEffect(() => {
    if (!userId || userId === 'guest') {
      setFavoriteTeams([]);
      return;
    }

    if (!supabase || !useRemote) {
      loadLocalFavorites();
      return;
    }

    supabase
      .from('favorite_teams')
      .select('*')
      .eq('user_id', userId)
      .order('team_name', { ascending: true })
      .then(({ data, error }) => {
        if (error) {
          console.error('[Favorite teams] Could not load favorites:', error);
          return;
        }

        setFavoriteTeams(((data ?? []) as FavoriteTeamRow[]).map(mapFavoriteTeamRow));
      });
  }, [loadLocalFavorites, useRemote, userId]);

  const toggleFavoriteTeam = useCallback(
    async (teamName: string) => {
      const existingFavorite = favoriteTeams.find((favorite) => favorite.teamName === teamName);

      if (supabase && useRemote) {
        if (existingFavorite) {
          const { error } = await supabase
            .from('favorite_teams')
            .delete()
            .eq('id', existingFavorite.id)
            .eq('user_id', userId);

          if (error) {
            console.error('[Favorite teams] Delete failed:', error);
            return { ok: false, message: error.message };
          }

          setFavoriteTeams((current) =>
            current.filter((favorite) => favorite.id !== existingFavorite.id),
          );
          return { ok: true, message: t.favoriteRemoved(teamName) };
        }

        const { data, error } = await supabase
          .from('favorite_teams')
          .insert({ user_id: userId, team_name: teamName })
          .select()
          .single();

        if (error) {
          console.error('[Favorite teams] Insert failed:', error);
          return { ok: false, message: error.message };
        }

        const savedFavorite = mapFavoriteTeamRow(data as FavoriteTeamRow);
        setFavoriteTeams((current) => [...current, savedFavorite]);
        return { ok: true, message: t.favoriteAdded(teamName) };
      }

      const storedFavorites = window.localStorage.getItem(STORAGE_KEY);
      const allFavorites = storedFavorites ? (JSON.parse(storedFavorites) as FavoriteTeam[]) : [];
      const nextFavorites = existingFavorite
        ? allFavorites.filter((favorite) => favorite.id !== existingFavorite.id)
        : [
            ...allFavorites,
            {
              id: crypto.randomUUID(),
              userId,
              teamName,
              createdAt: new Date().toISOString(),
            },
          ];

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextFavorites));
      setFavoriteTeams(nextFavorites.filter((favorite) => favorite.userId === userId));
      return {
        ok: true,
        message: existingFavorite ? t.favoriteRemovedLocal : t.favoriteAddedLocal,
      };
    },
    [favoriteTeams, t, useRemote, userId],
  );

  const favoriteTeamNames = useMemo(
    () => favoriteTeams.map((favorite) => favorite.teamName),
    [favoriteTeams],
  );

  return useMemo(
    () => ({ favoriteTeams, favoriteTeamNames, toggleFavoriteTeam }),
    [favoriteTeamNames, favoriteTeams, toggleFavoriteTeam],
  );
}

function mapFavoriteTeamRow(row: FavoriteTeamRow): FavoriteTeam {
  return {
    id: row.id,
    userId: row.user_id,
    teamName: row.team_name,
    createdAt: row.created_at,
  };
}
