import { useState } from 'react';
import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { ApiError } from '../../../api/client';
import { useAuth } from '../../../auth/AuthProvider';
import { AppText } from '../../../components/AppText';
import { BackHeader } from '../../../components/BackHeader';
import { Button } from '../../../components/Button';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TextField } from '../../../components/TextField';
import { colors } from '../../../theme/colors';
import { shadows } from '../../../theme/shadows';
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

  const rules = [
    {
      label: 'Minimal 8 karakter',
      met: newPassword.length >= 8,
    },
    {
      label: 'Berbeda dari password saat ini',
      met: newPassword.length > 0 && newPassword !== currentPassword,
    },
    {
      label: 'Sama dengan konfirmasi password baru',
      met:
        passwordConfirmation.length > 0 &&
        newPassword === passwordConfirmation,
    },
  ];

  return (
    <ScreenContainer contentContainerStyle={{ paddingTop: spacing.md }}>
      <BackHeader
        accessibilityHint="Kembali ke layar profil"
        marginBottom={spacing.lg}
        title="Ubah password"
      />

      {/* Dark Maroon Banner */}
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.headerDark,
          borderRadius: spacing.cardRadius,
          flexDirection: 'row',
          gap: spacing.md,
          marginBottom: spacing.lg,
          padding: spacing.lg,
          ...shadows.card,
        }}
      >
        <View
          style={{
            alignItems: 'center',
            backgroundColor: colors.goldBadgeBg,
            borderRadius: spacing.inputRadius,
            height: 48,
            justifyContent: 'center',
            width: 48,
          }}
        >
          <SymbolView
            name={{ ios: 'key.fill', android: 'vpn_key', web: 'vpn_key' }}
            size={24}
            tintColor={colors.headerDark}
          />
        </View>
        <View style={{ flex: 1 }}>
          <AppText
            variant="bodyStrong"
            style={{ color: colors.surface, marginBottom: spacing.xxs }}
          >
            Buat password yang aman
          </AppText>
          <AppText
            variant="caption"
            style={{
              color: colors.primaryMutedText,
              fontSize: 13,
              lineHeight: 18,
            }}
          >
            Gunakan password yang mudah Anda ingat dan tidak dibagikan kepada
            orang lain.
          </AppText>
        </View>
      </View>

      <TextField
        autoCapitalize="none"
        autoComplete="current-password"
        error={fieldErrors.current_password?.[0]}
        label="Password saat ini"
        onChangeText={setCurrentPassword}
        placeholder="Masukkan password saat ini"
        secureTextEntry
        value={currentPassword}
      />
      <TextField
        autoCapitalize="none"
        autoComplete="new-password"
        error={fieldErrors.password?.[0]}
        label="Password baru"
        onChangeText={setNewPassword}
        placeholder="Masukkan password baru"
        secureTextEntry
        value={newPassword}
      />
      <TextField
        autoCapitalize="none"
        autoComplete="new-password"
        error={fieldErrors.password_confirmation?.[0]}
        label="Konfirmasi password baru"
        onChangeText={setPasswordConfirmation}
        placeholder="Masukkan ulang password baru"
        secureTextEntry
        value={passwordConfirmation}
      />

      {/* Password Rules Card matching server validation */}
      <View
        style={{
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: spacing.cardRadius,
          borderWidth: spacing.hairline,
          marginBottom: spacing.lg,
          padding: spacing.md,
          ...shadows.card,
        }}
      >
        <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
          Aturan password
        </AppText>
        <View style={{ gap: spacing.xs }}>
          {rules.map((rule) => (
            <View
              key={rule.label}
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                gap: spacing.xs,
              }}
            >
              <SymbolView
                name={{
                  ios: rule.met ? 'checkmark.circle.fill' : 'checkmark',
                  android: rule.met ? 'check_circle' : 'check',
                  web: rule.met ? 'check_circle' : 'check',
                }}
                size={16}
                tintColor={rule.met ? colors.success : colors.textMuted}
              />
              <AppText
                variant="caption"
                style={{
                  color: rule.met ? colors.success : colors.textMuted,
                  fontSize: 13,
                  lineHeight: 18,
                }}
              >
                {rule.label}
              </AppText>
            </View>
          ))}
        </View>
      </View>

      {error ? <InlineMessage message={error} /> : null}
      {saved ? <InlineMessage message={saved} success /> : null}
      <Button
        loading={saving}
        onPress={savePassword}
        title="Simpan password baru"
      />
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
