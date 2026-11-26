import { Link } from 'expo-router';
import { Alert, Pressable, Text } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { Button } from '../../components/Button';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors } from '../../theme/colors';

export default function HomeScreen() {
  const { user, logout } = useAuth();

  const signOut = async () => {
    try {
      await logout();
    } catch (error) {
      Alert.alert(
        'Sesi sudah ditutup',
        error instanceof Error
          ? error.message
          : 'Sesi ditutup di perangkat ini, tetapi server tidak dapat dihubungi.'
      );
    }
  };

  return (
    <ScreenContainer centered>
      <Text
        style={{
          color: colors.primary,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 26,
          marginBottom: 8,
          textAlign: 'center',
        }}
      >
        Halo, {user?.name ?? ''}
      </Text>
      <Text
        style={{
          color: colors.textMuted,
          fontFamily: 'PlusJakartaSans_400Regular',
          lineHeight: 23,
          marginBottom: 24,
          textAlign: 'center',
        }}
      >
        Selamat datang di Sinau.
      </Text>
      <Link href="/profile" asChild>
        <Pressable
          accessibilityRole="button"
          style={{
            alignItems: 'center',
            backgroundColor: colors.primary,
            borderRadius: 12,
            justifyContent: 'center',
            minHeight: 52,
            paddingHorizontal: 20,
            width: '100%',
          }}
        >
          <Text
            style={{
              color: colors.background,
              fontFamily: 'PlusJakartaSans_600SemiBold',
              fontSize: 15,
            }}
          >
            Profil
          </Text>
        </Pressable>
      </Link>
      <Button
        title="Keluar"
        variant="secondary"
        onPress={signOut}
      />
    </ScreenContainer>
  );
}
