import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { PropsWithChildren } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

type ScreenContainerProps = PropsWithChildren<{
  contentContainerStyle?: StyleProp<ViewStyle>;
  centered?: boolean;
  scroll?: boolean;
}>;

export function ScreenContainer({
  children,
  contentContainerStyle,
  centered = false,
  scroll = true,
}: ScreenContainerProps) {
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <SafeAreaView
        style={{ backgroundColor: colors.background, flex: 1 }}
      >
        {scroll ? (
          <ScrollView
            contentContainerStyle={[
              {
                flexGrow: 1,
                justifyContent: centered ? 'center' : 'flex-start',
                padding: spacing.xl,
                paddingBottom: spacing.xxxl,
                paddingTop: spacing.xxl,
              },
              contentContainerStyle,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              {
                flex: 1,
                justifyContent: centered ? 'center' : 'flex-start',
                padding: spacing.xl,
              },
              contentContainerStyle,
            ]}
          >
            {children}
          </View>
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}
