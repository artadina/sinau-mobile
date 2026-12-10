import { colors } from './colors';

// NFR-10: teks utama minimal 17 dan keterangan minimal 15.
export const typography = {
  title: {
    color: colors.text,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 26,
    lineHeight: 36,
  },
  heading: {
    color: colors.text,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 20,
    lineHeight: 28,
  },
  metric: {
    color: colors.text,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 24,
    lineHeight: 32,
  },
  question: {
    color: colors.text,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 19,
    lineHeight: 28,
  },
  body: {
    color: colors.text,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 17,
    lineHeight: 24,
  },
  bodyStrong: {
    color: colors.text,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 17,
    lineHeight: 24,
  },
  caption: {
    color: colors.textMuted,
    fontFamily: 'PlusJakartaSans_400Regular',
    fontSize: 15,
    lineHeight: 21,
  },
  button: {
    color: colors.surface,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    lineHeight: 24,
  },
} as const;
