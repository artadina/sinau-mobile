import { useState } from 'react';
import { router } from 'expo-router';
import { ApiError } from '../../../api/client';
import { useAuth } from '../../../auth/AuthProvider';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

export default function AccountPasswordScreen() {
  const { changePassword } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const savePassword = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSaved(null);
    try {
      const message = await changePassword(
        currentPassword,
        newPassword,
        passwordConfirmation
      );
      setCurrentPassword('');
      setNewPassword('');
      setPasswordConfirmation('');
      setSaved(message);
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 422) {
        setFieldErrors(saveError.fieldErrors ?? {});
      } else {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'Password belum berhasil diubah. Silakan coba lagi.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <Button title="Kembali" variant="text" onPress={() => router.back()} />
      <AppText
        variant="title"
        style={{ color: colors.primary, marginBottom: spacing.xxs }}
      >
        Ubah password
      </AppText>
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.lg }}
      >
        Gunakan password yang mudah Anda ingat dan tidak dibagikan kepada orang
        lain.
      </AppText>

      <Card>
        <TextField
          autoCapitalize="none"
          autoComplete="current-password"
          error={fieldErrors.current_password?.[0]}
          label="Password saat ini"
          onChangeText={setCurrentPassword}
          secureTextEntry
          value={currentPassword}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="new-password"
          error={fieldErrors.password?.[0]}
          hint="Minimal 8 karakter."
          label="Password baru"
          onChangeText={setNewPassword}
          secureTextEntry
          value={newPassword}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="new-password"
          error={fieldErrors.password_confirmation?.[0]}
          label="Konfirmasi password baru"
          onChangeText={setPasswordConfirmation}
          secureTextEntry
          value={passwordConfirmation}
        />
        {error ? <InlineMessage message={error} /> : null}
        {saved ? <InlineMessage message={saved} success /> : null}
        <Button
          title="Simpan password baru"
          loading={saving}
          onPress={savePassword}
        />
      </Card>
    </ScreenContainer>
  );
}

function InlineMessage({
  message,
  success = false,
}: {
  message: string;
  success?: boolean;
}) {
  return (
    <AppText
      accessibilityRole={success ? undefined : 'alert'}
      style={{
        color: success ? colors.success : colors.danger,
        marginBottom: spacing.sm,
      }}
    >
      {message}
    </AppText>
  );
}
