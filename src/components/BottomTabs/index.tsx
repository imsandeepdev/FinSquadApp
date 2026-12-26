import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from '../../screens/Microfinance/Shell/Home';
import CustomersScreen from '../../screens/Microfinance/Shell/Customers';
import CentersScreen from '../../screens/Microfinance/Center/Centers';
import CollectScreen from '../../screens/Microfinance/Repayment/Collect';
import MoreScreen from '../../screens/Microfinance/Shell/More';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { HOME_INDICATOR_TRIM, MIN_GAP, ON_PILL, getStyles } from './styles';
import { useTheme } from '../../utils/provider/themeProvider';
import { DURATION, timing } from '../../utils/motion';

/**
 * Microfinance (JLG) agent shell: Home · Customers · Centers · Collect · More.
 * Other products get their own tab set later; this bar only reads TABS.
 */
const TABS: { name: string; label: string; icon: IconName; component: React.ComponentType<any> }[] = [
  { name: 'Home', label: 'Home', icon: 'home', component: HomeScreen },
  { name: 'Customers', label: 'Customers', icon: 'users', component: CustomersScreen },
  { name: 'Centers', label: 'Centers', icon: 'mapPin', component: CentersScreen },
  { name: 'Collect', label: 'Collect', icon: 'wallet', component: CollectScreen },
  { name: 'More', label: 'More', icon: 'menu', component: MoreScreen },
];

const Tab = createBottomTabNavigator();

type Box = { x: number; width: number };

/** The open tab shows its icon and name on the white pill; the others are their icon alone (their name is the accessibility label). */
const TabItem: React.FC<{ tab: (typeof TABS)[number]; focused: boolean; onPress: () => void; onBox: (b: Box) => void }> = ({ tab, focused, onPress, onBox }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  return (
    <Pressable
      style={[styles.item, focused && styles.itemOn]}
      onPress={onPress}
      onLayout={e => onBox({ x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width })}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={tab.label}>
      <AppIcon name={tab.icon} size={22} color={focused ? ON_PILL : themeColor.inkMuted} strokeWidth={focused ? 2.1 : 1.75} />
      {focused ? (
        // A large system font does not push the other tabs out of the bar.
        <AppText variant="sm" bold numberOfLines={1} maxFontSizeMultiplier={1.15} style={styles.label}>
          {tab.label}
        </AppText>
      ) : null}
    </Pressable>
  );
};

// Exported for the edge-to-edge test.
export const TabBar = ({ state, navigation }: BottomTabBarProps) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const insets = useSafeAreaInsets();

  // The white pill is one view behind the tabs: it slides and resizes to the open tab's box.
  const [boxes, setBoxes] = useState<Record<number, Box>>({});
  const left = useRef(new Animated.Value(0)).current;
  const width = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const box = boxes[state.index];
  useEffect(() => {
    if (!box) return;
    if (!placed.current) {
      // The first time it is simply there.
      placed.current = true;
      left.setValue(box.x);
      width.setValue(box.width);
      return;
    }
    Animated.parallel([
      timing(left, box.x, { duration: DURATION.base, native: false }),
      timing(width, box.width, { duration: DURATION.base, native: false }),
    ]).start();
  }, [box?.x, box?.width, left, width]); // eslint-disable-line react-hooks/exhaustive-deps

  // iOS: the home indicator needs less room than its inset gives. Android: edge-to-edge (Android 15+) draws the system buttons
  // over the app, so the whole inset stays clear; where the phone gives none, the bar keeps a small gap of its own.
  const bottom = Math.max(Platform.OS === 'ios' ? insets.bottom - HOME_INDICATOR_TRIM : insets.bottom, MIN_GAP);

  return (
    <View style={[styles.dock, { backgroundColor: themeColor.background, paddingBottom: bottom }]} accessibilityRole="tablist">
      <View style={styles.bar}>
        {box ? <Animated.View pointerEvents="none" style={[styles.pill, { left, width }]} /> : null}
        {state.routes.map((route, index) => {
          const tab = TABS.find(t => t.name === route.name)!;
          const focused = state.index === index;
          return (
            <TabItem
              key={route.key}
              tab={tab}
              focused={focused}
              onBox={b => setBoxes(all => (all[index]?.x === b.x && all[index]?.width === b.width ? all : { ...all, [index]: b }))}
              onPress={() => {
                const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) {
                  navigation.navigate(route.name as never);
                }
              }}
            />
          );
        })}
      </View>
    </View>
  );
};

const BottomTabs: React.FC = () => (
  <Tab.Navigator initialRouteName="Home" tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
    {TABS.map(t => (
      <Tab.Screen key={t.name} name={t.name} component={t.component} />
    ))}
  </Tab.Navigator>
);

export default BottomTabs;
