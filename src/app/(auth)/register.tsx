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

export default function RegisterScreen() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const submit = async () => {
    setProcessing(true);
    setError(null);
    setFieldErrors({});
    try {
      // FR-L01, AB-01: server menetapkan role Learner; klien tidak mengirim role.
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
        ...(businessName.trim()
          ? { business_name: businessName.trim() }
          : {}),
      });
    } catch (registrationError) {
      if (
        registrationError instanceof ApiError &&
        registrationError.status === 422
      ) {
        setFieldErrors(registrationError.fieldErrors ?? {});
      } else {
        setError(
          registrationError instanceof Error
            ? registrationError.message
            : 'Pendaftaran belum berhasil. Silakan coba lagi.'
        );
      }
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ScreenContainer>
      <AppText
        variant="title"
        style={{ color: colors.primary, marginBottom: spacing.xs }}
      >
        Buat akun
      </AppText>
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.xl }}
      >
        Daftar untuk mulai menggunakan Sinau.
      </AppText>

      <TextField
        autoCapitalize="words"
        autoComplete="name"
        error={fieldErrors.name?.[0]}
        hint="Nama panggilan boleh digunakan."
        label="Nama"
        onChangeText={setName}
        placeholder="Nama Anda"
        value={name}
      />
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
        autoCapitalize="words"
        error={fieldErrors.business_name?.[0]}
        hint="Boleh dikosongkan."
        label="Nama usaha (opsional)"
        onChangeText={setBusinessName}
        placeholder="Nama usaha"
        value={businessName}
      />
      <TextField
        autoCapitalize="none"
        autoComplete="new-password"
        error={fieldErrors.password?.[0]}
        hint="Minimal 8 karakter."
        label="Password"
        onChangeText={setPassword}
        placeholder="Buat password"
        secureTextEntry
        value={password}
      />
      <TextField
        autoCapitalize="none"
        autoComplete="new-password"
        error={fieldErrors.password_confirmation?.[0]}
        label="Konfirmasi password"
        onChangeText={setPasswordConfirmation}
        placeholder="Ulangi password"
        secureTextEntry
        value={passwordConfirmation}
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
      <Button title="Daftar" loading={processing} onPress={submit} />
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xxs,
          justifyContent: 'center',
          marginTop: spacing.sm,
          minHeight: spacing.tapMin,
        }}
      >
        <AppText variant="body" style={{ color: colors.textMuted }}>
          Sudah punya akun?
        </AppText>
        <Link href="/login" asChild>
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
              Masuk
            </AppText>
          </Pressable>
        </Link>
      </View>
    </ScreenContainer>
  );
}
