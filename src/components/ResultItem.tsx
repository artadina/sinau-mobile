import { View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import type { TestResultItem } from '../api/tests';
import { AppText } from './AppText';
import { Card } from './Card';
import { HtmlText } from './HtmlText';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { htmlToPlainText } from '../utils/htmlText';

type ResultItemInput = Omit<TestResultItem, 'position'> & {
  position?: number;
  learner_answers?: string[] | null;
  learner_answer?: string | string[] | null;
  selected_keys?: string[] | null;
  correct_keys?: string[] | null;
  correct_key?: string | string[] | null;
  options?: Record<string, string> | null;
  explanation?: string | null;
};

function toKeyArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === 'string');
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return [value.trim()];
  }
  return [];
}

function answerLabels(
  keys: string[] | null | undefined,
  options: Record<string, string> | null | undefined
) {
  const safeKeys = toKeyArray(keys);
  if (safeKeys.length === 0) return 'Belum dijawab';
  const safeOptions = options ?? {};
  return safeKeys
    .map((key) => {
      const rawOption = safeOptions[key] ?? key;
      return `${key}. ${htmlToPlainText(rawOption)}`;
    })
    .join(', ');
}

type ResultItemProps = {
  item: ResultItemInput;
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
  const learnerKeys = toKeyArray(
    item.learner_answers ?? item.selected_keys ?? item.learner_answer
  );
  const correctKeys = toKeyArray(item.correct_keys ?? item.correct_key);
  const explanationHtml =
    htmlToPlainText(item.explanation).length > 0 && item.explanation
      ? item.explanation
      : 'Belum ada pembahasan.';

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

      <HtmlText
        variant="question"
        html={item.question_text}
        horizontalInset={(spacing.lg + spacing.md) * 2}
        style={{ marginBottom: spacing.md }}
      />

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
          {answerLabels(learnerKeys, item.options)}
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
          {answerLabels(correctKeys, item.options)}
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
        <HtmlText
          variant="body"
          html={explanationHtml}
          horizontalInset={(spacing.lg + spacing.md * 2) * 2}
        />
      </View>
    </Card>
  );
}
