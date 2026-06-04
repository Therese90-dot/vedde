import { BarChart3, Home, Trophy, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Page } from '../App';
import type { Language, Translation } from '../lib/i18n';

type AppShellProps = {
  children: ReactNode;
  activePage: Page;
  language: Language;
  onNavigate: (page: Page) => void;
  onToggleLanguage: () => void;
  onSignOut: () => void;
  displayName: string;
  t: Translation;
};

export function AppShell({
  children,
  activePage,
  displayName,
  language,
  onNavigate,
  onSignOut,
  onToggleLanguage,
  t,
}: AppShellProps) {
  const navItems: Array<{ page: Page; label: string; icon: typeof Home }> = [
    { page: 'home', label: t.navMatches, icon: Home },
    { page: 'predictions', label: t.navPredictions, icon: UserRound },
    { page: 'groups', label: t.navGroups, icon: Trophy },
    { page: 'leaderboard', label: t.navLeaderboard, icon: BarChart3 },
  ];

  return (
    <div className="app-frame">
      <header className="topbar">
        <button className="brand-button" onClick={() => onNavigate('home')} type="button">
          <span className="brand-ball">⚽</span>
          <span>
            <strong>{t.appName}</strong>
            <small>{t.appSubtitle}</small>
          </span>
        </button>
        <div className="profile-pill">
          <span>{displayName}</span>
          <button
            aria-label={t.languageButton}
            className="language-button"
            onClick={onToggleLanguage}
            type="button"
          >
            {language === 'no' ? 'EN' : 'NO'}
          </button>
          <button onClick={onSignOut} type="button">
            {t.logout}
          </button>
        </div>
      </header>

      <main className="content">{children}</main>

      <nav className="bottom-nav" aria-label="Hovedmeny">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              className={activePage === item.page ? 'active' : ''}
              key={item.page}
              onClick={() => onNavigate(item.page)}
              type="button"
            >
              <Icon aria-hidden="true" size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
