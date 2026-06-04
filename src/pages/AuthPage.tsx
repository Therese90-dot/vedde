import { FormEvent, useState } from 'react';
import { hasSupabaseConfig, supabase } from '../lib/supabase';
import type { Translation } from '../lib/i18n';

type AuthPageProps = {
  onDemoLogin: (name: string) => void;
  t: Translation;
};

export function AuthPage({ onDemoLogin: _onDemoLogin, t }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage('');
    setIsSubmitting(true);

    if (!supabase) {
      const fallbackMessage = t.supabaseNotConfigured;
      console.error('[Supabase auth] Client is not ready:', fallbackMessage);
      setMessage(fallbackMessage);
      setIsSubmitting(false);
      return;
    }

    try {
      const response =
        mode === 'login'
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: { data: { display_name: displayName || email.split('@')[0] } },
            });

      if (response.error) {
        console.error('[Supabase auth] Auth error:', response.error);
        setMessage(response.error.message);
      } else if (mode === 'register') {
        setMessage(t.checkEmail);
      }
    } catch (error) {
      console.error('[Supabase auth] Request failed:', error);
      const errorMessage = error instanceof Error ? error.message : '';
      setMessage(
        errorMessage.toLowerCase().includes('failed to fetch')
          ? t.supabaseNetworkError
          : errorMessage
            ? t.supabaseRequestFailed(errorMessage)
          : t.supabaseGenericError,
      );
    }

    setIsSubmitting(false);
  }

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <div className="pitch-badge">{t.authBadge}</div>
        <h1>{t.appName}</h1>
        <p>{t.authIntro}</p>
        <div className="hero-stickers" aria-hidden="true">
          <span>⚽</span>
          <span>🏆</span>
          <span>🎮</span>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-card-sticker" aria-hidden="true">
          ⭐
        </div>
        <div className="segmented">
          <button
            className={mode === 'login' ? 'active' : ''}
            onClick={() => setMode('login')}
            type="button"
          >
            {t.login}
          </button>
          <button
            className={mode === 'register' ? 'active' : ''}
            onClick={() => setMode('register')}
            type="button"
          >
            {t.register}
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <label>
              {t.displayName}
              <input
                autoComplete="nickname"
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder={t.displayNamePlaceholder}
                type="text"
                value={displayName}
              />
            </label>
          )}
          <label>
            {t.email}
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t.emailPlaceholder}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            {t.password}
            <input
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={6}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={t.passwordPlaceholder}
              required
              type="password"
              value={password}
            />
          </label>

          {message && <p className="form-message">{message}</p>}

          <button className="primary-button wide" disabled={isSubmitting} type="submit">
            {isSubmitting ? t.working : mode === 'login' ? t.login : t.createUser}
          </button>
        </form>

        {!hasSupabaseConfig && (
          <p className="config-note">
            {t.supabaseNotConfigured}
          </p>
        )}
      </section>
    </main>
  );
}
