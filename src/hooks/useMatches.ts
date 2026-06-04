import { useEffect, useState } from 'react';
import { dummyMatches } from '../data/dummyMatches';
import { supabase } from '../lib/supabase';
import type { Match } from '../types';

type MatchRow = {
  id: string;
  match_number: number | null;
  home_team: string;
  away_team: string;
  kickoff_time: string;
  group_name: string | null;
  venue: string | null;
  city: string | null;
  stage: string;
  status: Match['status'];
  home_score: number | null;
  away_score: number | null;
};

export function useMatches() {
  const [matches, setMatches] = useState<Match[]>(dummyMatches);
  const [loading, setLoading] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase
      .from('matches')
      .select('*')
      .order('kickoff_time', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data && data.length > 0) {
          setMatches((data as MatchRow[]).map(mapMatchRow));
        } else {
          setMatches(dummyMatches);
        }
        setLoading(false);
      });
  }, []);

  return { matches, loading };
}

function mapMatchRow(row: MatchRow): Match {
  return {
    id: row.id,
    matchNumber: row.match_number ?? 0,
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    kickoffTime: row.kickoff_time,
    groupName: row.group_name,
    venue: row.venue ?? '',
    city: row.city ?? '',
    stage: row.stage,
    status: row.status,
    homeScore: row.home_score,
    awayScore: row.away_score,
  };
}
