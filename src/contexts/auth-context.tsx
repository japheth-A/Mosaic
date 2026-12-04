import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import * as Linking from 'expo-linking';

import { isSupabaseConfigured, requireSupabase } from '@/lib/supabase';

type AuthContextValue = {
  session: Session | null;
  recoveryPending: boolean;
  isLoading: boolean;
  isConfigured: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  verifyEmail: (email: string, token: string) => Promise<void>;
  resendVerification: (email: string) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [recoveryPending, setRecoveryPending] = useState(false);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const client = requireSupabase();
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecoveryPending(true);
      if (event === 'USER_UPDATED' || event === 'SIGNED_OUT') setRecoveryPending(false);
      if (nextSession && !nextSession.user.email_confirmed_at) {
        setSession(null);
        void client.auth.signOut();
      } else {
        setSession(nextSession);
      }
      setIsLoading(false);
    });

    const handledCodes = new Set<string>();
    const handleAuthUrl = async (url: string) => {
      const code = Linking.parse(url).queryParams?.code;
      if (typeof code !== 'string' || handledCodes.has(code)) return;
      handledCodes.add(code);
      const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
      if (exchangeError) throw exchangeError;
    };
    const linkingSubscription = Linking.addEventListener('url', ({ url }) => {
      void handleAuthUrl(url).catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : 'Unable to open the secure account link.');
      });
    });

    void (async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) await handleAuthUrl(initialUrl);
        const { data, error: sessionError } = await client.auth.getSession();
        if (sessionError) throw sessionError;
        const nextSession = data.session;
        if (nextSession && !nextSession.user.email_confirmed_at) {
          setSession(null);
          void client.auth.signOut();
        } else {
          setSession(nextSession);
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Unable to restore your session.');
      } finally {
        setIsLoading(false);
      }
    })();

    return () => {
      subscription.unsubscribe();
      linkingSubscription.remove();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      recoveryPending,
      isLoading,
      isConfigured: isSupabaseConfigured,
      error,
      signIn: async (email, password) => {
        const { error: authError } = await requireSupabase().auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      },
      signUp: async (name, email, password) => {
        const { error: authError } = await requireSupabase().auth.signUp({
          email,
          password,
          options: { data: { display_name: name } },
        });
        if (authError) throw authError;
      },
      verifyEmail: async (email, token) => {
        const { error: authError } = await requireSupabase().auth.verifyOtp({
          email,
          token,
          type: 'email',
        });
        if (authError) throw authError;
      },
      resendVerification: async (email) => {
        const { error: authError } = await requireSupabase().auth.resend({ type: 'signup', email });
        if (authError) throw authError;
      },
      sendPasswordReset: async (email) => {
        const { error: authError } = await requireSupabase().auth.resetPasswordForEmail(email, {
          redirectTo: Linking.createURL(''),
        });
        if (authError) throw authError;
      },
      updatePassword: async (password) => {
        const { error: authError } = await requireSupabase().auth.updateUser({ password });
        if (authError) throw authError;
        setRecoveryPending(false);
      },
      signOut: async () => {
        const { error: authError } = await requireSupabase().auth.signOut();
        if (authError) throw authError;
      },
    }),
    [error, isLoading, recoveryPending, session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
