import { ActivityIndicator, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';

export function LoadingState({ message = 'Memuat data...' }: { message?: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      style={{
        alignItems: 'center',
        flex: 1,
        justifyContent: 'center',
        padding: spacing.xl,
      }}
    >
      <ActivityIndicator color={colors.primary} />
      <AppText
        variant="caption"
        style={{ marginTop: spacing.sm, textAlign: 'center' }}
      >
        {message}
      </AppText>
    </View>
  );
}
