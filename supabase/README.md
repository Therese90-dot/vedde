# Tippekampen Supabase

Kjør `npm run seed:matches` for å generere `seed-worldcup-2026-matches.sql`.

Importer deretter SQL-filen i Supabase SQL Editor. Importen bruker `match_number`
som unik nøkkel og `upsert`, så kampplanen kan kjøres på nytt uten duplikater.

Seed-generatoren bruker `data/world-cup-2026-kickoffclock.json` hvis filen finnes,
ellers forsøker den å hente:

`https://www.kickoffclock.com/downloads/world-cup-2026-schedule.json`
