import { View } from 'react-native';
import type { ModuleStep } from '../api/learning';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

export function ModuleStepRow({
  step,
  position,
}: {
  step: ModuleStep;
  position: number;
}) {
  const status = step.locked ? 'terkunci' : step.status ?? 'belum';
  const title = step.title?.trim() || step.label?.trim() || `Langkah ${position}`;

  return (
    <Card style={{ padding: spacing.sm }}>
      <View
        accessibilityLabel={`${title}, ${status}`}
        accessibilityState={{ disabled: step.locked === true }}
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
        }}
      >
        <AppText variant="bodyStrong">{position}.</AppText>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
            {title}
          </AppText>
          <StatusBadge status={status} />
        </View>
      </View>
    </Card>
  );
}
