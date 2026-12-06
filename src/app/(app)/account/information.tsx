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

export default function AccountInformationScreen() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [businessName, setBusinessName] = useState(user?.business_name ?? '');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const saveProfile = async () => {
    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSaved(false);
    try {
      // FR-L05, AB-16: email tidak dapat diubah melalui endpoint profil.
      await updateProfile(name.trim(), businessName.trim());
      setSaved(true);
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 422) {
        setFieldErrors(saveError.fieldErrors ?? {});
      } else {
        setError(
          saveError instanceof Error
            ? saveError.message
            : 'Profil belum berhasil disimpan. Silakan coba lagi.'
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
        Informasi akun
      </AppText>
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.lg }}
      >
        Periksa atau ubah informasi akun Anda.
      </AppText>

      <Card>
        <TextField
          autoCapitalize="words"
          error={fieldErrors.name?.[0]}
          label="Nama"
          onChangeText={setName}
          value={name}
        />
        <TextField
          autoCapitalize="none"
          editable={false}
          label="Email"
          value={user?.email ?? ''}
        />
        <TextField
          autoCapitalize="words"
          error={fieldErrors.business_name?.[0]}
          hint="Boleh dikosongkan."
          label="Nama usaha (opsional)"
          onChangeText={setBusinessName}
          value={businessName}
        />
        {error ? <InlineMessage message={error} /> : null}
        {saved ? (
          <InlineMessage message="Informasi akun berhasil diperbarui." success />
        ) : null}
        <Button
          title="Simpan perubahan"
          loading={saving}
          onPress={saveProfile}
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
