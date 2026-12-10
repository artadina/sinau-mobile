import { colors } from './colors';
import { spacing } from './spacing';

export const shadows = {
  card: {
    elevation: spacing.xs,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: spacing.xxs },
    shadowOpacity: 0.08,
    shadowRadius: spacing.sm,
  },
  floatingBar: {
    elevation: 10,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 14,
  },
} as const;
