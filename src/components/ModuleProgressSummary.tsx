import { View } from 'react-native';
import type { ModuleProgressPosition } from '../api/learning';
import { spacing } from '../theme/spacing';
import { clampProgressPercentage } from '../utils/moduleProgress';
import { AppText } from './AppText';
import { ProgressBar } from './ProgressBar';

type ModuleProgressSummaryProps = {
  progressPercentage: number;
  progress?: ModuleProgressPosition;
};

export function ModuleProgressSummary({
  progressPercentage,
  progress,
}: ModuleProgressSummaryProps) {
  // FR-L08, FR-L09: percentage and position are supplied by the server.
  const value = clampProgressPercentage(progressPercentage);

  return (
    <View>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: spacing.sm,
          marginBottom: spacing.xs,
        }}
      >
        <View style={{ flex: 1 }}>
          <ProgressBar progress={value} label={`Progres modul ${value}%`} />
        </View>
        <AppText variant="bodyStrong">{value}%</AppText>
      </View>
      <AppText variant="body">
        {progress?.position_label?.trim() || 'Posisi belajar belum tersedia'}
      </AppText>
    </View>
  );
}
