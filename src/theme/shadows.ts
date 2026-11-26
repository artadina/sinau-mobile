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
} as const;
