import { router } from 'expo-router';
import { View } from 'react-native';
import { Card } from './Card';
import { AppText } from './AppText';
import { Button } from './Button';
import { formatDuration } from '../utils/formatDuration';
import { spacing } from '../theme/spacing';
import type { HomeData } from '../api/learning';

export function ContinueCard({
  continueLearning,
}: {
  continueLearning: HomeData['continue_learning'];
}) {
  if (!continueLearning) {
    return (
      <Card>
        <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
          Mulai belajar
        </AppText>
        <AppText variant="body" style={{ marginBottom: spacing.md }}>
          Pilih modul yang ingin kamu pelajari.
        </AppText>
        <Button
          title="Mulai belajar"
          onPress={() => router.push('/modules')}
        />
      </Card>
    );
  }

  return (
    <Card>
      <AppText variant="heading" style={{ marginBottom: spacing.xs }}>
        Lanjutkan belajar
      </AppText>
      <AppText variant="bodyStrong">{continueLearning.unit_title}</AppText>
      <AppText variant="caption" style={{ marginTop: spacing.xxs }}>
        {continueLearning.module_title}
      </AppText>
      {continueLearning.remaining_duration !== null ? (
        <AppText variant="caption" style={{ marginTop: spacing.xs }}>
          Sisa {formatDuration(continueLearning.remaining_duration)}
        </AppText>
      ) : null}
      <View style={{ marginTop: spacing.md }}>
        <Button
          title="Lanjutkan"
          onPress={() =>
            router.push({
              pathname: '/units/[unitId]',
              params: {
                unitId: String(continueLearning.unit_id),
                moduleId: String(continueLearning.module_id),
                title: continueLearning.unit_title,
              },
            })
          }
        />
      </View>
    </Card>
  );
}
