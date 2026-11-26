import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { ApiError, api } from '../../api/client';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const submit = async () => {
    setProcessing(true);
    setError(null);
    setFieldError(null);
    setSuccessMessage(null);
    try {
      const response = await api<{ message: string }>('/api/forgot-password', {
        method: 'POST',
        auth: false,
        body: { email: email.trim() },
      });
      setSuccessMessage(response.message);
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 422) {
        setFieldError(requestError.fieldErrors?.email?.[0] ?? null);
      } else {
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Permintaan belum berhasil. Silakan coba lagi.'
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
        Lupa password?
      </AppText>
      <AppText
        variant="body"
        style={{
          color: colors.textMuted,
          marginBottom: spacing.xl,
        }}
      >
        Masukkan email akun Anda. Jika terdaftar, tautan untuk mengatur ulang
        password akan dikirim ke email.
      </AppText>
      <TextField
        autoCapitalize="none"
        autoComplete="email"
        autoCorrect={false}
        error={fieldError ?? undefined}
        keyboardType="email-address"
        label="Email"
        onChangeText={setEmail}
        placeholder="nama@email.com"
        value={email}
      />

      {successMessage ? (
        <>
          <AppText
            accessibilityRole="alert"
            style={{
              color: colors.success,
              marginBottom: spacing.xs,
            }}
          >
            {successMessage}
          </AppText>
          <AppText
            variant="body"
            style={{
              color: colors.text,
              marginBottom: spacing.md,
            }}
          >
            Buka tautan di email untuk membuat password baru melalui halaman
            web. Setelah berhasil, kembali ke aplikasi dan masuk dengan
            password baru.
          </AppText>
        </>
      ) : null}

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
      {!successMessage ? (
        <Button title="Kirim tautan" loading={processing} onPress={submit} />
      ) : null}
      <Link href="/login" asChild>
        <Pressable
          accessibilityRole="link"
          style={{ alignSelf: 'center', justifyContent: 'center', minHeight: spacing.tapMin }}
        >
          <AppText variant="bodyStrong" style={{ color: colors.primary }}>
            Kembali ke masuk
          </AppText>
        </Pressable>
      </Link>
    </ScreenContainer>
  );
}
