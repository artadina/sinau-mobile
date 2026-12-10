import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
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
  const statusColor = item.is_correct ? colors.success : colors.danger;
  const statusBg = item.is_correct ? colors.successSoft : colors.dangerSoft;
  const statusBorder = item.is_correct
    ? colors.successBorder
    : colors.dangerBorder;

  return (
    <Card>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: spacing.xs,
          justifyContent: 'space-between',
          marginBottom: spacing.xs,
        }}
      >
        {item.position !== undefined ? (
          <AppText
            variant="caption"
            style={{
              fontFamily: 'PlusJakartaSans_600SemiBold',
            }}
          >
            Soal {item.position}
          </AppText>
        ) : (
          <View />
        )}
        <View
          style={{
            alignItems: 'center',
            backgroundColor: statusBg,
            borderColor: statusBorder,
            borderRadius: spacing.pillRadius,
            borderWidth: spacing.hairline,
            flexDirection: 'row',
            gap: spacing.xxs,
            paddingHorizontal: spacing.sm,
            paddingVertical: 3,
          }}
        >
          <SymbolView
            name={
              item.is_correct
                ? {
                    ios: 'checkmark.circle.fill',
                    android: 'check_circle',
                    web: 'check_circle',
                  }
                : {
                    ios: 'xmark.circle.fill',
                    android: 'cancel',
                    web: 'cancel',
                  }
            }
            size={14}
            tintColor={statusColor}
          />
          <AppText
            variant="caption"
            style={{
              color: statusColor,
              fontFamily: 'PlusJakartaSans_700Bold',
              fontSize: 13,
              lineHeight: 17,
            }}
          >
            {item.is_correct ? 'Benar' : incorrectLabel.replace(/^×\s*/, '')}
          </AppText>
        </View>
      </View>

      <AppText variant="question" style={{ marginBottom: spacing.md }}>
        {item.question_text}
      </AppText>

      <View
        style={{
          backgroundColor: item.is_correct
            ? colors.successSoft
            : colors.dangerSoft,
          borderColor: item.is_correct
            ? colors.successBorder
            : colors.dangerBorder,
          borderRadius: spacing.inputRadius,
          borderWidth: spacing.hairline,
          marginBottom: spacing.xs,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
        }}
      >
        <AppText
          variant="caption"
          style={{
            color: item.is_correct ? colors.success : colors.danger,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 12,
            lineHeight: 16,
            marginBottom: 2,
          }}
        >
          Jawabanmu
        </AppText>
        <AppText
          variant="bodyStrong"
          style={{
            color: colors.text,
            fontSize: 15,
            lineHeight: 21,
          }}
        >
          {answerLabels(item.learner_answers, item.options)}
        </AppText>
      </View>

      <View
        style={{
          backgroundColor: colors.successSoft,
          borderColor: colors.successBorder,
          borderRadius: spacing.inputRadius,
          borderWidth: spacing.hairline,
          marginBottom: spacing.sm,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.xs,
        }}
      >
        <AppText
          variant="caption"
          style={{
            color: colors.success,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 12,
            lineHeight: 16,
            marginBottom: 2,
          }}
        >
          Jawaban benar
        </AppText>
        <AppText
          variant="bodyStrong"
          style={{
            color: colors.success,
            fontSize: 15,
            lineHeight: 21,
          }}
        >
          {answerLabels(item.correct_keys, item.options)}
        </AppText>
      </View>

      <View
        style={{
          backgroundColor: colors.lockedSurface,
          borderColor: colors.border,
          borderRadius: spacing.inputRadius,
          borderWidth: spacing.hairline,
          padding: spacing.md,
        }}
      >
        <AppText
          variant="caption"
          style={{
            color: colors.textMuted,
            fontFamily: 'PlusJakartaSans_700Bold',
            fontSize: 12,
            letterSpacing: 0.4,
            lineHeight: 16,
            marginBottom: spacing.xxs,
            textTransform: 'uppercase',
          }}
        >
          Pembahasan
        </AppText>
        <AppText variant="body">{item.explanation}</AppText>
      </View>
    </Card>
  );
}
