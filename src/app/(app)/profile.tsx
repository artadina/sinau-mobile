import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { TextField } from '../../components/TextField';
import { colors } from '../../theme/colors';

function firstError(
  fieldErrors: Record<string, string[]> | undefined,
  field: string
) {
  return fieldErrors?.[field]?.[0];
}

export default function ProfileScreen() {
  const {
    user,
    updateProfile,
    changePassword,
    deleteAccount,
    logout,
  } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [businessName, setBusinessName] = useState(user?.business_name ?? '');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileFieldErrors, setProfileFieldErrors] = useState<
    Record<string, string[]>
  >({});
  const [profileSaved, setProfileSaved] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<
    Record<string, string[]>
  >({});
  const [passwordSaved, setPasswordSaved] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [confirmingDeletion, setConfirmingDeletion] = useState(false);
  const [deletionPassword, setDeletionPassword] = useState('');
  const [deletionError, setDeletionError] = useState<string | null>(null);
  const [deletionFieldErrors, setDeletionFieldErrors] = useState<
    Record<string, string[]>
  >({});
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const saveProfile = async () => {
    setSavingProfile(true);
    setProfileError(null);
    setProfileFieldErrors({});
    setProfileSaved(false);
    try {
      // FR-L05, AB-16: email tidak dapat diubah melalui endpoint profil.
      await updateProfile(name.trim(), businessName.trim());
      setProfileSaved(true);
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 422) {
        setProfileFieldErrors(saveError.fieldErrors ?? {});
      } else {
        setProfileError(
          saveError instanceof Error
            ? saveError.message
            : 'Profil belum berhasil disimpan. Silakan coba lagi.'
        );
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async () => {
    setSavingPassword(true);
    setPasswordError(null);
    setPasswordFieldErrors({});
    setPasswordSaved(null);
    try {
      const message = await changePassword(
        currentPassword,
        newPassword,
        passwordConfirmation
      );
      setCurrentPassword('');
      setNewPassword('');
      setPasswordConfirmation('');
      setPasswordSaved(message);
    } catch (saveError) {
      if (saveError instanceof ApiError && saveError.status === 422) {
        setPasswordFieldErrors(saveError.fieldErrors ?? {});
      } else {
        setPasswordError(
          saveError instanceof Error
            ? saveError.message
            : 'Password belum berhasil diubah. Silakan coba lagi.'
        );
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const confirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeletionError(null);
    setDeletionFieldErrors({});
    try {
      // FR-L06, AC-43: penghapusan akun harus dikonfirmasi dengan password.
      await deleteAccount(deletionPassword);
    } catch (deleteError) {
      if (deleteError instanceof ApiError && deleteError.status === 422) {
        setDeletionFieldErrors(deleteError.fieldErrors ?? {});
      } else {
        setDeletionError(
          deleteError instanceof Error
            ? deleteError.message
            : 'Akun belum berhasil dihapus. Silakan coba lagi.'
        );
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const signOut = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Sesi sudah ditutup',
        error instanceof Error
          ? error.message
          : 'Sesi ditutup di perangkat ini, tetapi server tidak dapat dihubungi.'
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <ScreenContainer>
      <Text style={pageTitleStyle}>Profil</Text>
      <Text style={introStyle}>
        Kelola informasi akun Anda di sini.
      </Text>

      <View style={sectionStyle}>
        <Text style={sectionTitleStyle}>Informasi akun</Text>
        <TextField
          autoCapitalize="words"
          error={firstError(profileFieldErrors, 'name')}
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
          error={firstError(profileFieldErrors, 'business_name')}
          hint="Boleh dikosongkan."
          label="Nama usaha (opsional)"
          onChangeText={setBusinessName}
          value={businessName}
        />
        {profileError ? <InlineMessage message={profileError} /> : null}
        {profileSaved ? (
          <InlineMessage message="Profil berhasil diperbarui." success />
        ) : null}
        <Button
          title="Simpan profil"
          loading={savingProfile}
          onPress={saveProfile}
        />
      </View>

      <View style={sectionStyle}>
        <Text style={sectionTitleStyle}>Ubah password</Text>
        <TextField
          autoCapitalize="none"
          autoComplete="current-password"
          error={firstError(passwordFieldErrors, 'current_password')}
          label="Password saat ini"
          onChangeText={setCurrentPassword}
          secureTextEntry
          value={currentPassword}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="new-password"
          error={firstError(passwordFieldErrors, 'password')}
          hint="Minimal 8 karakter."
          label="Password baru"
          onChangeText={setNewPassword}
          secureTextEntry
          value={newPassword}
        />
        <TextField
          autoCapitalize="none"
          autoComplete="new-password"
          error={firstError(passwordFieldErrors, 'password_confirmation')}
          label="Konfirmasi password baru"
          onChangeText={setPasswordConfirmation}
          secureTextEntry
          value={passwordConfirmation}
        />
        {passwordError ? <InlineMessage message={passwordError} /> : null}
        {passwordSaved ? (
          <InlineMessage message={passwordSaved} success />
        ) : null}
        <Button
          title="Ubah password"
          loading={savingPassword}
          onPress={savePassword}
        />
      </View>

      <View style={sectionStyle}>
        <Text style={sectionTitleStyle}>Keluar dari akun</Text>
        <Button
          title="Keluar"
          loading={loggingOut}
          variant="secondary"
          onPress={signOut}
        />
      </View>

      <View style={[sectionStyle, { borderColor: colors.danger }]}>
        <Text style={sectionTitleStyle}>Hapus akun</Text>
        <Text style={bodyStyle}>
          Akun dan data personal akan dihapus sesuai kebijakan data. Tindakan
          ini tidak dapat dibatalkan.
        </Text>
        {!confirmingDeletion ? (
          <Button
            title="Lanjutkan hapus akun"
            variant="danger"
            onPress={() => {
              setConfirmingDeletion(true);
              setDeletionError(null);
              setDeletionFieldErrors({});
            }}
          />
        ) : (
          <>
            <TextField
              autoCapitalize="none"
              autoComplete="current-password"
              error={firstError(deletionFieldErrors, 'password')}
              hint="Masukkan password untuk mengonfirmasi."
              label="Password saat ini"
              onChangeText={setDeletionPassword}
              secureTextEntry
              value={deletionPassword}
            />
            {deletionError ? <InlineMessage message={deletionError} /> : null}
            <Button
              title="Ya, hapus akun"
              loading={deletingAccount}
              variant="danger"
              onPress={confirmDeleteAccount}
            />
            <Button
              title="Batal"
              disabled={deletingAccount}
              variant="secondary"
              onPress={() => {
                setConfirmingDeletion(false);
                setDeletionPassword('');
                setDeletionError(null);
                setDeletionFieldErrors({});
              }}
            />
          </>
        )}
      </View>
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
    <Text
      accessibilityRole={success ? undefined : 'alert'}
      style={{
        color: success ? colors.success : colors.danger,
        fontFamily: 'PlusJakartaSans_400Regular',
        lineHeight: 21,
        marginBottom: 12,
      }}
    >
      {message}
    </Text>
  );
}

const pageTitleStyle = {
  color: colors.primary,
  fontFamily: 'PlusJakartaSans_700Bold' as const,
  fontSize: 28,
  marginBottom: 6,
};

const introStyle = {
  color: colors.textMuted,
  fontFamily: 'PlusJakartaSans_400Regular' as const,
  lineHeight: 23,
  marginBottom: 20,
};

const sectionStyle = {
  backgroundColor: colors.surface,
  borderColor: colors.border,
  borderRadius: 16,
  borderWidth: 1,
  marginBottom: 18,
  padding: 16,
};

const sectionTitleStyle = {
  color: colors.text,
  fontFamily: 'PlusJakartaSans_700Bold' as const,
  fontSize: 17,
  marginBottom: 14,
};

const bodyStyle = {
  color: colors.textMuted,
  fontFamily: 'PlusJakartaSans_400Regular' as const,
  lineHeight: 22,
  marginBottom: 14,
};
