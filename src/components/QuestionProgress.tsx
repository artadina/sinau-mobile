import { AppText } from './AppText';
import { ProgressBar } from './ProgressBar';
import { spacing } from '../theme/spacing';
import { View } from 'react-native';

type QuestionProgressProps = {
  current: number;
  total: number;
};

export function QuestionProgress({ current, total }: QuestionProgressProps) {
  const progress = total > 0 ? (current / total) * 100 : 0;
  return (
    <View style={{ marginBottom: spacing.md }}>
      <AppText
        variant="caption"
        style={{ marginBottom: spacing.xs }}
        accessibilityLiveRegion="polite"
      >
        Soal {current} dari {total}
      </AppText>
      <ProgressBar progress={progress} label={`Soal ${current} dari ${total}`} />
    </View>
  );
}
