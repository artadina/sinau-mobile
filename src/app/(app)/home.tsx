import { Alert, Pressable, Text, View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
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
    <View
      style={{
        alignItems: 'center',
        backgroundColor: colors.background,
        flex: 1,
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Text
        style={{
          color: colors.primary,
          fontFamily: 'PlusJakartaSans_700Bold',
          fontSize: 24,
          marginBottom: 24,
        }}
      >
        Halo, {user?.name ?? ''}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={signOut}
        style={{
          backgroundColor: colors.primary,
          borderRadius: 10,
          paddingHorizontal: 24,
          paddingVertical: 12,
        }}
      >
        <Text
          style={{
            color: colors.background,
            fontFamily: 'PlusJakartaSans_600SemiBold',
          }}
        >
          Keluar
        </Text>
      </Pressable>
    </View>
  );
}
