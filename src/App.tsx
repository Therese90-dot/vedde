import { useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AuthStatus } from './components/AuthStatus';
import { FootballEgg } from './components/FootballEgg';
import { useAuth } from './hooks/useAuth';
import { useFavoriteTeams } from './hooks/useFavoriteTeams';
import { useGroups } from './hooks/useGroups';
import { useMatches } from './hooks/useMatches';
import { usePredictions } from './hooks/usePredictions';
import { supabase } from './lib/supabase';
import { type Language, translations } from './lib/i18n';
import { AuthPage } from './pages/AuthPage';
import { GroupsPage } from './pages/GroupsPage';
import { HomePage } from './pages/HomePage';
import { LeaderboardPage } from './pages/LeaderboardPage';
import { MyPredictionsPage } from './pages/MyPredictionsPage';

export type Page = 'home' | 'predictions' | 'groups' | 'leaderboard';

export function App() {
  const { user, loading, isConfigured } = useAuth();
  const [page, setPage] = useState<Page>('home');
  const [language, setLanguage] = useState<Language>('no');
  const [demoUser, setDemoUser] = useState<{ id: string; name: string } | null>(null);
  const t = translations[language];

  const userId = user?.id ?? demoUser?.id ?? 'guest';
  const useRemote = Boolean(user && isConfigured);
  const displayName = useMemo(() => {
    const metadataName = user?.user_metadata?.display_name;
    if (typeof metadataName === 'string' && metadataName.trim()) {
      return metadataName;
    }

    return demoUser?.name ?? user?.email?.split('@')[0] ?? t.defaultDisplayName;
  }, [demoUser?.name, t.defaultDisplayName, user?.email, user?.user_metadata?.display_name]);

  const { matches } = useMatches();
  const { predictions, savePrediction } = usePredictions(userId, useRemote, t);
  const { favoriteTeamNames, toggleFavoriteTeam } = useFavoriteTeams(userId, useRemote, t);
  const { groups, createGroup, joinGroup } = useGroups(userId, useRemote);

  async function signOut() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setDemoUser(null);
    setPage('home');
  }

  if (loading) {
    return <div className="loading-screen">{t.loading}</div>;
  }

  if (!user && !demoUser) {
    return (
      <AuthPage
        onDemoLogin={(name) => setDemoUser({ id: crypto.randomUUID(), name })}
        t={t}
      />
    );
  }

  return (
    <AppShell
      activePage={page}
      displayName={displayName}
      language={language}
      onNavigate={setPage}
      onSignOut={signOut}
      onToggleLanguage={() => setLanguage((current) => (current === 'no' ? 'en' : 'no'))}
      t={t}
    >
      <AuthStatus email={user?.email ?? 'demo@example.com'} onSignOut={signOut} t={t} />
      <FootballEgg t={t} />
      {page === 'home' && (
        <HomePage
          favoriteTeamNames={favoriteTeamNames}
          matches={matches}
          onSavePrediction={savePrediction}
          onToggleFavoriteTeam={toggleFavoriteTeam}
          predictions={predictions}
          t={t}
        />
      )}
      {page === 'predictions' && (
        <MyPredictionsPage matches={matches} predictions={predictions} t={t} />
      )}
      {page === 'groups' && (
        <GroupsPage groups={groups} onCreateGroup={createGroup} onJoinGroup={joinGroup} t={t} />
      )}
      {page === 'leaderboard' && (
        <LeaderboardPage
          displayName={displayName}
          groups={groups}
          predictions={predictions}
          t={t}
          userId={userId}
        />
      )}
      {!isConfigured && <div className="demo-ribbon">{t.demoRibbon}</div>}
    </AppShell>
  );
}
