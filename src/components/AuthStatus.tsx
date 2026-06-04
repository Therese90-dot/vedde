import { LogOut } from 'lucide-react';
import type { Translation } from '../lib/i18n';

type AuthStatusProps = {
  email: string;
  onSignOut: () => void;
  t: Translation;
};

export function AuthStatus({ email, onSignOut, t }: AuthStatusProps) {
  return (
    <section className="auth-status">
      <div>
        <span>{t.loggedInAs}</span>
        <strong>{email}</strong>
      </div>
      <button className="secondary-button" onClick={onSignOut} type="button">
        <LogOut size={18} aria-hidden="true" />
        {t.logout}
      </button>
    </section>
  );
}
