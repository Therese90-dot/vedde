import { useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { hasSupabaseConfig, supabase } from '../lib/supabase';

type AuthState = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    session: null,
    user: null,
    loading: hasSupabaseConfig,
  });

  useEffect(() => {
    if (!supabase) {
      setAuthState({ session: null, user: null, loading: false });
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setAuthState({
        session: data.session,
        user: data.session?.user ?? null,
        loading: false,
      });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState({ session, user: session?.user ?? null, loading: false });
    });

    return () => subscription.unsubscribe();
  }, []);

  return useMemo(
    () => ({
      ...authState,
      isConfigured: hasSupabaseConfig,
    }),
    [authState],
  );
}
