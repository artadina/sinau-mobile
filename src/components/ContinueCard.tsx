import { router } from 'expo-router';
import { View } from 'react-native';
import { Card } from './Card';
import { AppText } from './AppText';
import { Button } from './Button';
import { ProgressBar } from './ProgressBar';
import { formatDuration } from '../utils/formatDuration';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import type { HomeData, ModuleSummary } from '../api/learning';
import type { ProgressModule } from '../api/history';

export function ContinueCard({
  continueLearning,
  module,
  progress,
}: {
  continueLearning: HomeData['continue_learning'];
  module?: ModuleSummary;
  progress?: ProgressModule;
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
    <Card
      style={{
        backgroundColor: colors.primaryDark,
        borderColor: colors.primaryDark,
      }}
    >
      <AppText
        variant="caption"
        style={{ color: colors.primarySoft, marginBottom: spacing.xs }}
      >
        Lanjutkan belajar
      </AppText>
      <AppText variant="heading" style={{ color: colors.surface }}>
        {continueLearning.module_title}
      </AppText>
      <AppText
        variant="bodyStrong"
        style={{ color: colors.surface, marginTop: spacing.xxs }}
      >
        {continueLearning.unit_title}
      </AppText>
      {progress && progress.units_total > 0 ? (
        <View style={{ marginTop: spacing.md }}>
          <AppText
            variant="caption"
            style={{ color: colors.surface, marginBottom: spacing.xs }}
          >
            Unit {Math.min(progress.units_completed + 1, progress.units_total)} dari{' '}
            {progress.units_total}
          </AppText>
          {module ? (
            <ProgressBar
              fillColor={colors.surface}
              label={`Progres modul ${module.progress_percentage}%`}
              progress={module.progress_percentage}
              trackColor={colors.primary}
            />
          ) : null}
        </View>
      ) : null}
      {continueLearning.remaining_duration !== null ? (
        <AppText
          variant="caption"
          style={{ color: colors.primarySoft, marginTop: spacing.xs }}
        >
          Sisa {formatDuration(continueLearning.remaining_duration)}
        </AppText>
      ) : null}
      <View style={{ marginTop: spacing.md }}>
        <Button
          title="Lanjutkan belajar"
          variant="secondary"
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
