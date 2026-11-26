import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const submit = async () => {
    setProcessing(true);
    setError(null);
    setFieldErrors({});
    try {
      await login(email.trim(), password);
    } catch (loginError) {
      if (loginError instanceof ApiError && loginError.status === 422) {
        setFieldErrors(loginError.fieldErrors ?? {});
      } else {
        setError(
          loginError instanceof Error
            ? loginError.message
            : 'Belum berhasil masuk. Silakan coba lagi.'
        );
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScreenContainer centered>
      <Text
        style={{
          color: colors.primary,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 28,
          marginBottom: 8,
        }}
      >
        Masuk ke Sinau
      </Text>
      <Text
        style={{
          color: colors.textMuted,
          fontFamily: 'PlusJakartaSans_400Regular',
          lineHeight: 23,
          marginBottom: 24,
        }}
      >
        Gunakan email dan password akun Anda.
      </Text>

      <TextField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        error={fieldErrors.email?.[0]}
        keyboardType="email-address"
        label="Email"
        onChangeText={setEmail}
        placeholder="nama@email.com"
        value={email}
      />
      <TextField
        autoCapitalize="none"
        autoComplete="current-password"
        error={fieldErrors.password?.[0]}
        label="Password"
        onChangeText={setPassword}
        onSubmitEditing={() => {
          void submit();
        }}
        placeholder="Password"
        returnKeyType="done"
        secureTextEntry
        value={password}
      />

      {error ? (
        <Text
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            fontFamily: 'PlusJakartaSans_400Regular',
            lineHeight: 20,
            marginBottom: 14,
          }}
        >
          {error}
        </Text>
      ) : null}
      <Button
        title="Masuk"
        loading={processing}
        onPress={submit}
      />

      <Link href="/forgot-password" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'center', minHeight: 48, justifyContent: 'center' }}
        >
          <Text
            style={{
              color: colors.primary,
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Lupa password?
          </Text>
        </Pressable>
      </Link>
      <Text
        style={{
          color: colors.textMuted,
          fontFamily: 'PlusJakartaSans_400Regular',
          textAlign: 'center',
        }}
      >
        Belum punya akun?{' '}
        <Link href="/register" asChild>
          <Pressable accessibilityRole="link">
            <Text
              style={{
                color: colors.primary,
                fontFamily: 'PlusJakartaSans_600SemiBold',
              }}
            >
              Daftar
            </Text>
          </Pressable>
        </Link>
      </Text>
    </ScreenContainer>
  );
}
