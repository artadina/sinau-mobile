import { View } from 'react-native';
import type { TestResultItem } from '../api/tests';
import { AppText } from './AppText';
import { Card } from './Card';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

function answerLabels(keys: string[], options: Record<string, string>) {
  if (keys.length === 0) return 'Belum dijawab';
  return keys
    .map((key) => `${key}. ${options[key] ?? key}`)
    .join(', ');
}

type ResultItemProps = {
  item: Omit<TestResultItem, 'position'> & { position?: number };
  incorrectLabel?: string;
};

export function ResultItem({
  item,
  incorrectLabel = '× Bisa dipelajari lagi',
}: ResultItemProps) {
  return (
    <Card>
      {item.position !== undefined ? (
        <AppText variant="caption" style={{ marginBottom: spacing.xs }}>
          Soal {item.position}
        </AppText>
      ) : null}
      <AppText variant="question" style={{ marginBottom: spacing.md }}>
        {item.question_text}
      </AppText>
      <AppText
        variant="bodyStrong"
        style={{
          color: item.is_correct ? colors.success : colors.warning,
          marginBottom: spacing.xs,
        }}
      >
        {item.is_correct ? '✓ Benar' : incorrectLabel}
      </AppText>
      <AppText variant="caption" style={{ marginBottom: spacing.xs }}>
        Jawabanmu: {answerLabels(item.learner_answers, item.options)}
      </AppText>
      <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
        Jawaban benar: {answerLabels(item.correct_keys, item.options)}
      </AppText>
      <View
        style={{
          backgroundColor: colors.background,
          borderRadius: spacing.inputRadius,
          padding: spacing.md,
        }}
      >
        <AppText variant="body">{item.explanation}</AppText>
      </View>
    </Card>
  );
}
