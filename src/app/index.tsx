import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../auth/AuthProvider';
import { colors } from '../theme/colors';

export default function EntryScreen() {
  const { status } = useAuth();

  if (status === 'memuat') {
    return (
      <View
        style={{
          alignItems: 'center',
          backgroundColor: colors.background,
          flex: 1,
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  // AB-02: resolve the entry route based on the verified session status.
  if (status === 'tamu') return <Redirect href="/login" />;
  if (status === 'perlu_consent') return <Redirect href="/consent" />;
  return <Redirect href="/home" />;
}
