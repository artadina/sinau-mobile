import type { ComponentProps } from 'react';
import type { SymbolView } from 'expo-symbols';

type SymbolName = ComponentProps<typeof SymbolView>['name'];

export type TabRouteName =
  | 'home'
  | 'modules'
  | 'history'
  | 'achievements'
  | 'profile';

export type TabDefinition = {
  name: TabRouteName;
  label: string;
  accessibilityLabel: string;
  symbol: SymbolName;
};

export const TAB_MIN_FONT_SIZE = 11;

export const APP_TABS: readonly TabDefinition[] = [
  {
    name: 'home',
    label: 'Beranda',
    accessibilityLabel: 'Beranda',
    symbol: { ios: 'house.fill', android: 'home', web: 'home' },
  },
  {
    name: 'modules',
    label: 'Modul',
    accessibilityLabel: 'Modul',
    symbol: { ios: 'books.vertical.fill', android: 'menu_book', web: 'menu_book' },
  },
  {
    name: 'history',
    label: 'Riwayat',
    accessibilityLabel: 'Riwayat',
    symbol: {
      ios: 'clock.arrow.circlepath',
      android: 'history',
      web: 'history',
    },
  },
  {
    name: 'achievements',
    label: 'Pencapaian',
    accessibilityLabel: 'Pencapaian',
    symbol: { ios: 'rosette', android: 'emoji_events', web: 'emoji_events' },
  },
  {
    name: 'profile',
    label: 'Profil',
    accessibilityLabel: 'Profil',
    symbol: { ios: 'person.fill', android: 'person', web: 'person' },
  },
] as const;

export const TAB_BY_NAME: Record<TabRouteName, TabDefinition> = {
  home: APP_TABS[0],
  modules: APP_TABS[1],
  history: APP_TABS[2],
  achievements: APP_TABS[3],
  profile: APP_TABS[4],
};
