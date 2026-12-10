import { View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { clampProgressPercentage } from '../utils/moduleProgress';

type ProgressBarProps = {
  progress: number;
  label?: string;
  trackColor?: string;
  fillColor?: string;
};

export function ProgressBar({
  progress,
  label,
  trackColor = colors.border,
  fillColor = colors.primary,
}: ProgressBarProps) {
  const value = clampProgressPercentage(progress);

  return (
    <View
      accessibilityLabel={label ?? 'Kemajuan'}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: value }}
      style={{
        backgroundColor: trackColor,
        borderRadius: spacing.progressHeight,
        height: spacing.progressHeight,
        overflow: 'hidden',
      }}
    >
      <View
        style={{
          backgroundColor: fillColor,
          borderRadius: spacing.progressHeight,
          height: '100%',
          width: `${value}%`,
        }}
      />
    </View>
  );
}
