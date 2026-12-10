import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, Pressable, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { colors } from '../theme/colors';
import { shadows } from '../theme/shadows';
import { spacing } from '../theme/spacing';
import {
  TAB_BY_NAME,
  TAB_MIN_FONT_SIZE,
  type TabRouteName,
} from '../utils/navigationConfig';

type AppTabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

export function AppTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: AppTabBarProps) {
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () =>
      setKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  if (keyboardVisible) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={{
        bottom: 0,
        left: 0,
        paddingBottom: Math.max(insets.bottom, spacing.sm),
        paddingHorizontal: spacing.sm,
        position: 'absolute',
        right: 0,
      }}
    >
      <View
        accessibilityRole="tablist"
        style={{
          alignItems: 'center',
          backgroundColor: colors.tabBarBackground,
          borderRadius: spacing.sheetRadius,
          flexDirection: 'row',
          paddingHorizontal: spacing.xs,
          paddingVertical: spacing.xs,
          ...shadows.floatingBar,
        }}
      >
        {state.routes.map((route, index) => {
          const focused = index === state.index;
          const descriptor = descriptors[route.key];
          const tab = TAB_BY_NAME[route.name as TabRouteName];
          if (!tab || descriptor?.options.hidden) {
            return null;
          }

          const tintColor = focused ? colors.surface : colors.tabBarInactive;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityLabel={
                descriptor?.options.tabBarAccessibilityLabel ??
                tab.accessibilityLabel
              }
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              onLongPress={onLongPress}
              onPress={onPress}
              style={({ pressed }) => ({
                alignItems: 'center',
                flexGrow: 1,
                justifyContent: 'center',
                minHeight: spacing.tapMin,
                opacity: pressed ? 0.85 : 1,
                paddingHorizontal: 2,
                paddingVertical: 2,
              })}
              testID={descriptor?.options.tabBarButtonTestID}
            >
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: focused
                    ? colors.tabBarActiveCircle
                    : 'transparent',
                  borderRadius: 20,
                  height: 38,
                  justifyContent: 'center',
                  width: 38,
                }}
              >
                <SymbolView name={tab.symbol} size={20} tintColor={tintColor} />
              </View>
              <Text
                allowFontScaling
                style={{
                  color: tintColor,
                  fontFamily: focused
                    ? 'PlusJakartaSans_700Bold'
                    : 'PlusJakartaSans_400Regular',
                  fontSize: TAB_MIN_FONT_SIZE,
                  lineHeight: 15,
                  marginTop: 2,
                  textAlign: 'center',
                }}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
