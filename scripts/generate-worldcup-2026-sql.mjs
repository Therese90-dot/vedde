import { mkdir, readFile, writeFile } from 'node:fs/promises';

const SOURCE_URL = 'https://www.kickoffclock.com/downloads/world-cup-2026-schedule.json';
const LOCAL_SOURCE_PATH = 'data/world-cup-2026-kickoffclock.json';
const OUTPUT_PATH = 'supabase/seed-worldcup-2026-matches.sql';

const stageTranslations = new Map([
  ['Round of 32', 'Sekstendelsfinale'],
  ['Round of 16', 'Åttedelsfinale'],
  ['Quarter-final', 'Kvartfinale'],
  ['Semi-final', 'Semifinale'],
  ['Third Place', 'Bronsefinale'],
  ['Final', 'Finale'],
]);

const sourceMatches = await loadMatches();

if (!Array.isArray(sourceMatches) || sourceMatches.length === 0) {
  throw new Error('No matches found in source JSON.');
}

const values = sourceMatches.map((match, index) => {
  const matchNumber = match.match ?? index + 1;
  const kickoffTime = `${match.date_utc}T${match.kickoff_utc}:00Z`;
  const groupName = isGroupStage(match.group) ? match.group : null;
  const stage = groupName ? 'Gruppespill' : translateStage(match.group);

  return `  (${[
    matchNumber,
    sqlString(match.team_a),
    sqlString(match.team_b),
    'null',
    'null',
    sqlString(kickoffTime),
    sqlString(groupName),
    sqlString(stage),
    sqlString(match.venue ?? 'TBD'),
    sqlString(match.city ?? ''),
    sqlString('upcoming'),
  ].join(', ')})`;
});

const sql = `-- FIFA World Cup 2026 matches for Tippekampen
-- Schedule control reference: https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/match-schedule-fixtures-results-teams-stadiums
-- Machine-readable seed source: ${SOURCE_URL}
-- Re-run this import when the schedule or knockout placeholders are updated.

insert into public.matches (
  match_number,
  home_team,
  away_team,
  home_score,
  away_score,
  kickoff_time,
  group_name,
  stage,
  venue,
  city,
  status
)
values
${values.join(',\n')}
on conflict (match_number) do update
set
  home_team = excluded.home_team,
  away_team = excluded.away_team,
  kickoff_time = excluded.kickoff_time,
  group_name = excluded.group_name,
  stage = excluded.stage,
  venue = excluded.venue,
  city = excluded.city;
`;

await mkdir('supabase', { recursive: true });
await writeFile(OUTPUT_PATH, sql);

console.log(`Wrote ${sourceMatches.length} matches to ${OUTPUT_PATH}`);

async function loadMatches() {
  try {
    const localJson = await readFile(LOCAL_SOURCE_PATH, 'utf8');
    return JSON.parse(localJson);
  } catch {
    const response = await fetch(SOURCE_URL);
    if (!response.ok) {
      throw new Error(`Could not fetch ${SOURCE_URL}: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }
}

function translateStage(round) {
  return stageTranslations.get(round) ?? round ?? 'Utslagsrunde';
}

function isGroupStage(groupOrRound) {
  return /^Group [A-L]$/.test(groupOrRound ?? '');
}

function sqlString(value) {
  if (value === null || value === undefined) {
    return 'null';
  }

  return `'${String(value).replaceAll("'", "''")}'`;
}
