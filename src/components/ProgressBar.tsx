import { View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { clampProgressPercentage } from '../utils/moduleProgress';

type ProgressBarProps = {
  progress: number;
  label?: string;
};

export function ProgressBar({ progress, label }: ProgressBarProps) {
  const value = clampProgressPercentage(progress);

  return (
    <View
      accessibilityLabel={label ?? 'Kemajuan'}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={{
        backgroundColor: colors.border,
        borderRadius: spacing.progressHeight,
        height: spacing.progressHeight,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          backgroundColor: colors.primary,
          borderRadius: spacing.progressHeight,
          height: '100%',
          width: `${value}%`,
        }}
      />
    </View>
  );
}
