import { SymbolView } from 'expo-symbols';
import { View } from 'react-native';
import type { TestStatus, UnitProgressStatus } from '../api/learning';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { AppText } from './AppText';

type Status = UnitProgressStatus | TestStatus | 'completed';

const statusStyles = {
  belum: {
    label: 'Belum dimulai',
    color: colors.textMuted,
    backgroundColor: colors.background,
    iosSymbol: 'circle',
    materialSymbol: 'radio_button_unchecked',
  },
  sedang: {
    label: 'Sedang dipelajari',
    color: colors.warning,
    backgroundColor: colors.warningSoft,
    iosSymbol: 'play.circle.fill',
    materialSymbol: 'play_circle',
  },
  selesai: {
    label: 'Selesai',
    color: colors.success,
    backgroundColor: colors.successSoft,
    iosSymbol: 'checkmark.circle.fill',
    materialSymbol: 'check_circle',
  },
  completed: {
    label: 'Selesai',
    color: colors.success,
    backgroundColor: colors.successSoft,
    iosSymbol: 'checkmark.circle.fill',
    materialSymbol: 'check_circle',
  },
  terkunci: {
    label: 'Terkunci',
    color: colors.warning,
    backgroundColor: colors.warningSoft,
    iosSymbol: 'lock.fill',
    materialSymbol: 'lock',
  },
} as const satisfies Record<
  Status,
  {
    label: string;
    color: string;
    backgroundColor: string;
    iosSymbol: string;
    materialSymbol: string;
  }
>;

export function StatusBadge({ status }: { status: Status }) {
  const style = statusStyles[status];

  return (
    <View
      accessibilityLabel={style.label}
      style={{
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: style.backgroundColor,
        borderRadius: spacing.cardRadius,
        flexDirection: 'row',
        gap: spacing.xs,
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
      }}
    >
      <SymbolView
        name={{
          ios: style.iosSymbol,
          android: style.materialSymbol,
          web: style.materialSymbol,
        }}
        size={spacing.iconSize}
        tintColor={style.color}
      />
      <AppText variant="caption" style={{ color: style.color }}>
        {style.label}
      </AppText>
    </View>
  );
}
