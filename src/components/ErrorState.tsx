import { View } from 'react-native';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';
import { Button } from './Button';

type ErrorStateProps = {
  message: string;
  onRetry: () => void;
};

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <View style={{ alignItems: 'center' }}>
      <AppText
        accessibilityRole="alert"
        style={{ marginBottom: spacing.md, textAlign: 'center' }}
      >
        {message}
      </AppText>
      <Button title="Coba lagi" onPress={onRetry} />
    </View>
  );
}
