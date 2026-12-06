import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../../auth/AuthProvider';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { Card } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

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
      <AppText
        variant="title"
        style={{ color: colors.primary, marginBottom: spacing.xxs }}
      >
        Akun
      </AppText>
      <AppText
        variant="body"
        style={{ color: colors.textMuted, marginBottom: spacing.lg }}
      >
        Kelola informasi dan keamanan akun Anda.
      </AppText>

      <Card style={{ padding: spacing.lg }}>
        <AppText variant="heading" style={{ marginBottom: spacing.xxs }}>
          {user?.name || 'Pengguna Sinau'}
        </AppText>
        <AppText variant="caption">{user?.email ?? ''}</AppText>
      </Card>

      <AppText
        variant="bodyStrong"
        style={{ marginBottom: spacing.xs, marginTop: spacing.xs }}
      >
        Informasi pribadi
      </AppText>
      <Card style={{ paddingHorizontal: spacing.sm, paddingVertical: 0 }}>
        <ProfileMenuItem
          title="Informasi akun"
          subtitle="Nama, email, dan nama usaha"
          last
          onPress={() => router.push('/account/information')}
        />
      </Card>

      <AppText
        variant="bodyStrong"
        style={{ marginBottom: spacing.xs, marginTop: spacing.xs }}
      >
        Keamanan
      </AppText>
      <Card style={{ paddingHorizontal: spacing.sm, paddingVertical: 0 }}>
        <ProfileMenuItem
          title="Ubah password"
          subtitle="Perbarui password akun Anda"
          last
          onPress={() => router.push('/account/password')}
        />
      </Card>

      <AppText
        variant="bodyStrong"
        style={{ marginBottom: spacing.xs, marginTop: spacing.xs }}
      >
        Akun dan akses
      </AppText>
      <Card style={{ paddingHorizontal: spacing.sm, paddingVertical: 0 }}>
        <ProfileMenuItem
          title="Hapus akun"
          subtitle="Hapus akun dan data Anda"
          destructive
          last
          onPress={() => router.push('/account/delete')}
        />
      </Card>

      {/* FR-L03: Learner dapat keluar dari akun melalui aplikasi. */}
      <Button
        title="Keluar dari akun"
        loading={loggingOut}
        variant="secondary"
        onPress={signOut}
      />
    </ScreenContainer>
  );
}

function ProfileMenuItem({
  title,
  subtitle,
  destructive = false,
  last = false,
  onPress,
}: {
  title: string;
  subtitle: string;
  destructive?: boolean;
  last?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        borderBottomColor: colors.border,
        borderBottomWidth: last ? 0 : spacing.hairline,
        flexDirection: 'row',
        minHeight: spacing.tapMin,
        opacity: pressed ? 0.75 : 1,
        paddingHorizontal: spacing.xs,
        paddingVertical: spacing.sm,
      })}
    >
      <View style={{ flex: 1 }}>
        <AppText
          variant="bodyStrong"
          style={{
            color: destructive ? colors.danger : colors.text,
            marginBottom: spacing.xxs,
          }}
        >
          {title}
        </AppText>
        <AppText variant="caption">{subtitle}</AppText>
      </View>
      <AppText
        variant="caption"
        style={{ color: destructive ? colors.danger : colors.primary }}
      >
        Buka
      </AppText>
    </Pressable>
  );
}
