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

export default function DeleteAccountScreen() {
  const { deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [deleting, setDeleting] = useState(false);

  const confirmDeleteAccount = async () => {
    setDeleting(true);
    setError(null);
    setFieldErrors({});
    try {
      // FR-L06, AC-43: penghapusan akun harus dikonfirmasi dengan password.
      await deleteAccount(password);
    } catch (deleteError) {
      if (deleteError instanceof ApiError && deleteError.status === 422) {
        setFieldErrors(deleteError.fieldErrors ?? {});
      } else {
        setError(
          deleteError instanceof Error
            ? deleteError.message
            : 'Akun belum berhasil dihapus. Silakan coba lagi.'
        );
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <ScreenContainer>
      <Button title="Kembali" variant="text" onPress={() => router.back()} />
      <AppText
        variant="title"
        style={{ color: colors.danger, marginBottom: spacing.xxs }}
      >
        Hapus akun
      </AppText>
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.lg }}
      >
        Akun dan data personal akan dihapus sesuai kebijakan data. Tindakan ini
        tidak dapat dibatalkan.
      </AppText>

      <Card tone="danger">
        <TextField
          autoCapitalize="none"
          autoComplete="current-password"
          error={fieldErrors.password?.[0]}
          hint="Masukkan password untuk mengonfirmasi."
          label="Password saat ini"
          onChangeText={setPassword}
          secureTextEntry
          value={password}
        />
        {error ? <InlineMessage message={error} /> : null}
        <Button
          title="Ya, hapus akun"
          loading={deleting}
          variant="danger"
          onPress={confirmDeleteAccount}
        />
      </Card>
    </ScreenContainer>
  );
}

function InlineMessage({ message }: { message: string }) {
  return (
    <AppText
      accessibilityRole="alert"
      style={{ color: colors.danger, marginBottom: spacing.sm }}
    >
      {message}
    </AppText>
  );
}
