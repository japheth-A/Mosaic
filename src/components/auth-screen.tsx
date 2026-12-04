import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/auth-context';

type AuthMode = 'signIn' | 'signUp' | 'verify' | 'reset' | 'updatePassword';

const ink = '#202326';
const muted = '#898D91';
const paper = '#F7F7F3';
const accent = '#7158D9';

export default function AuthScreen() {
  const { isConfigured, recoveryPending, error: sessionError, signIn, signUp, verifyEmail, resendVerification, sendPasswordReset, updatePassword } = useAuth();
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const activeMode = recoveryPending ? 'updatePassword' : mode;

  const run = async (action: () => Promise<void>, success?: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await action();
      if (success) setNotice(success);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    if (activeMode === 'signUp') {
      if (!name.trim()) {
        setError('Add your name to create an account.');
        return;
      }
      if (password.length < 8) {
        setError('Use a password with at least 8 characters.');
        return;
      }
      void run(async () => {
        await signUp(name.trim(), email.trim(), password);
        setMode('verify');
      }, 'Check your inbox for the confirmation code.');
      return;
    }
    if (activeMode === 'verify') {
      void run(async () => {
        await verifyEmail(email.trim(), token.trim());
      });
      return;
    }
    if (activeMode === 'reset') {
      void run(async () => {
        await sendPasswordReset(email.trim());
        setMode('signIn');
      }, 'If that email has an account, a password reset link is on its way.');
      return;
    }
    if (activeMode === 'updatePassword') {
      if (password.length < 8) {
        setError('Use a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('The passwords do not match.');
        return;
      }
      void run(() => updatePassword(password));
      return;
    }
    void run(() => signIn(email.trim(), password));
  };

  const startVerification = () => {
    if (!email.trim()) {
      setError('Enter your email address first.');
      return;
    }
    setMode('verify');
    void run(() => resendVerification(email.trim()), 'A verification code has been sent.');
  };

  const title =
    activeMode === 'verify'
      ? 'Check your email.'
      : activeMode === 'reset'
        ? 'Reset your password.'
        : activeMode === 'updatePassword'
          ? 'Choose a new password.'
          : activeMode === 'signIn'
            ? 'Welcome back.'
            : 'Find your people.';
  const description =
    activeMode === 'verify'
      ? `Enter the confirmation code sent to ${email || 'your email address'}.`
      : activeMode === 'reset'
        ? 'We’ll email you a secure password reset link.'
        : activeMode === 'updatePassword'
          ? 'Choose a new password to finish securing your account.'
          : activeMode === 'signIn'
            ? 'Log in to catch up with your people.'
            : 'A little bit of everything. A lot more of your people.';

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(450)} style={styles.card}>
            <View style={styles.brandMark}>
              <View style={styles.brandDotOne} />
              <View style={styles.brandDotTwo} />
              <View style={styles.brandDotThree} />
            </View>
            <Text style={styles.brand}>mosaic</Text>
            <Text style={styles.eyebrow}>A BIGGER LITTLE WORLD</Text>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.description}>{description}</Text>

            {!isConfigured && (
              <View style={styles.setupNotice}>
                <Text style={styles.setupTitle}>Backend setup needed</Text>
                <Text style={styles.setupText}>
                  Add your Supabase project URL and publishable anon key to the local environment, then apply the database migration described in the README. No account data is stored in this app until the backend is connected.
                </Text>
              </View>
            )}
            {(isConfigured || activeMode === 'signIn') && (
              <>
                {activeMode === 'signUp' && isConfigured && (
                  <TextInput
                    accessibilityLabel="Your name"
                    autoCapitalize="words"
                    onChangeText={setName}
                    placeholder="Your name"
                    placeholderTextColor={muted}
                    style={styles.input}
                    value={name}
                  />
                )}
                {activeMode !== 'updatePassword' && (
                  <TextInput
                    accessibilityLabel="Email address"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    onChangeText={setEmail}
                    placeholder="Email address"
                    placeholderTextColor={muted}
                    style={styles.input}
                    value={email}
                  />
                )}
                {activeMode === 'signIn' || activeMode === 'signUp' || activeMode === 'updatePassword' ? (
                  <TextInput
                    accessibilityLabel={activeMode === 'updatePassword' ? 'New password' : 'Password'}
                    autoCapitalize="none"
                    autoComplete={activeMode === 'signIn' ? 'current-password' : 'new-password'}
                    onChangeText={setPassword}
                    placeholder={activeMode === 'updatePassword' ? 'New password' : 'Password (at least 8 characters)'}
                    placeholderTextColor={muted}
                    secureTextEntry
                    style={styles.input}
                    value={password}
                  />
                ) : null}
                {activeMode === 'updatePassword' && (
                  <TextInput
                    accessibilityLabel="Confirm new password"
                    autoCapitalize="none"
                    autoComplete="new-password"
                    onChangeText={setConfirmPassword}
                    placeholder="Confirm new password"
                    placeholderTextColor={muted}
                    secureTextEntry
                    style={styles.input}
                    value={confirmPassword}
                  />
                )}
                {activeMode === 'verify' && (
                  <TextInput
                    accessibilityLabel="Email confirmation code"
                    autoCapitalize="none"
                    keyboardType="number-pad"
                    maxLength={8}
                    onChangeText={setToken}
                    placeholder="Confirmation code"
                    placeholderTextColor={muted}
                    style={[styles.input, styles.codeInput]}
                    value={token}
                  />
                )}
                {(error || sessionError) && <Text accessibilityRole="alert" style={styles.error}>{error || sessionError}</Text>}
                {notice && <Text style={styles.notice}>{notice}</Text>}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ disabled: busy || !isConfigured }}
                  disabled={busy || !isConfigured}
                  onPress={submit}
                  style={({ pressed }) => [
                    styles.primaryButton,
                    pressed && styles.pressed,
                    (busy || !isConfigured) && styles.disabled,
                  ]}>
                  {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>
                    {activeMode === 'verify'
                      ? 'Verify email'
                      : activeMode === 'reset'
                        ? 'Send reset link'
                        : activeMode === 'updatePassword'
                          ? 'Update password'
                          : activeMode === 'signUp'
                            ? 'Create account'
                            : 'Log in'}
                  </Text>}
                </Pressable>

                {!isConfigured ? null : activeMode === 'updatePassword' ? null : activeMode === 'verify' ? (
                  <View style={styles.inlineActions}>
                    <Pressable onPress={() => void run(() => resendVerification(email.trim()), 'A new code has been sent.')}>
                      <Text style={styles.actionText}>Resend code</Text>
                    </Pressable>
                    <Pressable onPress={() => setMode('signIn')}>
                      <Text style={styles.actionText}>Back to log in</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.inlineActions}>
                    {activeMode === 'signIn' ? (
                      <>
                        <Pressable onPress={() => setMode('signUp')}>
                          <Text style={styles.actionText}>Create account</Text>
                        </Pressable>
                        <Pressable onPress={() => setMode('reset')}>
                          <Text style={styles.actionText}>Forgot password?</Text>
                        </Pressable>
                        <Pressable onPress={startVerification}>
                          <Text style={styles.actionText}>Verify email</Text>
                        </Pressable>
                      </>
                    ) : (
                      <Pressable onPress={() => setMode('signIn')}>
                        <Text style={styles.actionText}>Already have an account? Log in</Text>
                      </Pressable>
                    )}
                  </View>
                )}
                {activeMode === 'signUp' && (
                  <Text style={styles.terms}>By continuing, you agree to be kind and keep this a welcoming space.</Text>
                )}
              </>
            )}
          </Animated.View>
          <Text style={styles.footer}>ONE PLACE. ALL YOUR PEOPLE.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: paper },
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 22 },
  card: { width: '100%', maxWidth: 430, borderRadius: 28, padding: 26, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EFEFEB' },
  brandMark: { width: 43, height: 43, borderRadius: 15, backgroundColor: '#ECE8FA', justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 2 },
  brandDotOne: { width: 8, height: 20, borderRadius: 5, backgroundColor: accent, transform: [{ rotate: '-25deg' }] },
  brandDotTwo: { width: 8, height: 25, borderRadius: 5, backgroundColor: '#A99AE7' },
  brandDotThree: { width: 8, height: 16, borderRadius: 5, backgroundColor: '#D0C8F3', transform: [{ rotate: '25deg' }] },
  brand: { color: ink, fontSize: 24, fontWeight: '800', letterSpacing: -1, marginTop: 10 },
  eyebrow: { color: muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4, marginTop: 32 },
  title: { color: ink, fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -1, marginTop: 8 },
  description: { color: '#666A68', fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 22 },
  input: { height: 50, color: ink, paddingHorizontal: 14, marginBottom: 11, borderRadius: 13, backgroundColor: '#F8F8F5', borderWidth: 1, borderColor: '#EEEFEA', fontSize: 14 },
  codeInput: { letterSpacing: 5, textAlign: 'center', fontSize: 18 },
  primaryButton: { minHeight: 50, borderRadius: 14, justifyContent: 'center', alignItems: 'center', backgroundColor: accent, marginTop: 5 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.65 },
  inlineActions: { flexDirection: 'row', justifyContent: 'space-between', gap: 14, marginTop: 19 },
  actionText: { color: accent, fontSize: 12, fontWeight: '700' },
  error: { color: '#A33B48', backgroundColor: '#FFF0F1', padding: 10, borderRadius: 9, fontSize: 12, marginBottom: 10 },
  notice: { color: '#467C57', backgroundColor: '#EEF8F0', padding: 10, borderRadius: 9, fontSize: 12, marginBottom: 10 },
  terms: { color: muted, textAlign: 'center', fontSize: 10, lineHeight: 16, marginTop: 20 },
  setupNotice: { padding: 15, backgroundColor: '#F4F1FF', borderRadius: 14, marginTop: 5 },
  setupTitle: { color: ink, fontSize: 14, fontWeight: '700', marginBottom: 6 },
  setupText: { color: '#666A68', fontSize: 12, lineHeight: 18 },
  footer: { color: '#A2A49F', fontSize: 9, fontWeight: '700', letterSpacing: 1.5, marginTop: 25 },
});
