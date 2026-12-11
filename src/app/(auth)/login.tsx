import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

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
      <AppText
        variant="title"
        style={{ color: colors.primary, marginBottom: spacing.xs }}
      >
        Masuk ke Sinau
      </AppText>
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.xl }}
      >
        Gunakan email dan password akun Anda.
      </AppText>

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
        <AppText
          accessibilityRole="alert"
          style={{
            color: colors.danger,
            marginBottom: spacing.sm,
          }}
        >
          {error}
        </AppText>
      ) : null}
      <Button title="Masuk" loading={processing} onPress={submit} />

      <Link href="/forgot-password" asChild>
        <Pressable accessibilityRole="link" style={{ alignSelf: 'center', minHeight: spacing.tapMin, justifyContent: 'center' }}>
          <AppText variant="bodyStrong" style={{ color: colors.primary }}>
            Lupa password?
          </AppText>
        </Pressable>
      </Link>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xxs,
          justifyContent: 'center',
          minHeight: spacing.tapMin,
        }}
      >
        <AppText variant="body" style={{ color: colors.textMuted }}>
          Belum punya akun?
        </AppText>
        <Link href="/register" asChild>
          <Pressable
            accessibilityRole="link"
            hitSlop={8}
            style={({ pressed }) => ({
              justifyContent: 'center',
              minHeight: spacing.tapMin,
              opacity: pressed ? 0.7 : 1,
              paddingHorizontal: spacing.xxs,
            })}
          >
            <AppText variant="bodyStrong" style={{ color: colors.primary }}>
              Daftar
            </AppText>
          </Pressable>
        </Link>
      </View>
    </ScreenContainer>
  );
}
