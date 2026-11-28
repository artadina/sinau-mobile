import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import type { ModuleDetail } from '../api/learning';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';
import { Card } from './Card';
import { StatusBadge } from './StatusBadge';

export function UnitRow({
  unit,
  moduleId,
  locked,
}: {
  unit: ModuleDetail['units'][number];
  moduleId: number;
  locked: boolean;
}) {
  return (
    <Pressable
      accessibilityHint={
        locked
          ? 'Kerjakan pre-test dulu supaya materi terbuka'
          : 'Buka unit'
      }
      accessibilityRole={locked ? undefined : 'button'}
      disabled={locked}
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
      onPress={() =>
        router.push({
          pathname: '/units/[unitId]',
          params: {
            unitId: String(unit.id),
            moduleId: String(moduleId),
            fromModule: '1',
            title: unit.title,
          },
        })
      }
    >
      <Card style={{ padding: spacing.sm }}>
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            gap: spacing.sm,
          }}
        >
          <AppText variant="bodyStrong">{unit.sequence_order}.</AppText>
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" style={{ marginBottom: spacing.xs }}>
              {unit.title}
            </AppText>
            <StatusBadge status={unit.status} />
          </View>
        </View>
      </Card>
    </Pressable>
  );
}
