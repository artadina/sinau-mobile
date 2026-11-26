import type { PropsWithChildren } from 'react';
import {
  Text,
  type StyleProp,
  type TextProps,
  type TextStyle,
} from 'react-native';
import { typography } from '../theme/typography';

type TextVariant = keyof typeof typography;

type AppTextProps = PropsWithChildren<
  Omit<TextProps, 'children' | 'style' | 'allowFontScaling' | 'maxFontSizeMultiplier'> & {
    variant?: TextVariant;
    style?: StyleProp<TextStyle>;
  }
>;

export function AppText({
  children,
  variant = 'body',
  style,
  ...props
}: AppTextProps) {
  return (
    <Text
      {...props}
      allowFontScaling
      maxFontSizeMultiplier={1.3}
      style={[typography[variant], style]}
    >
      {children}
    </Text>
  );
}
