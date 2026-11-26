import { View } from 'react-native';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';

type EmptyStateProps = {
  title: string;
  description?: string;
};

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <View style={{ alignItems: 'center', padding: spacing.xl }}>
      <AppText variant="heading" style={{ textAlign: 'center' }}>
        {title}
      </AppText>
      {description ? (
        <AppText
          variant="body"
          style={{ marginTop: spacing.xs, textAlign: 'center' }}
        >
          {description}
        </AppText>
      ) : null}
    </View>
  );
}
