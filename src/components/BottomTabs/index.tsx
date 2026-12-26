import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from '../../screens/Microfinance/Shell/Home';
import CustomersScreen from '../../screens/Microfinance/Shell/Customers';
import CentersScreen from '../../screens/Microfinance/Center/Centers';
import CollectScreen from '../../screens/Microfinance/Repayment/Collect';
import MoreScreen from '../../screens/Microfinance/Shell/More';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { getStyles } from './styles';
import { useTheme } from '../../utils/provider/themeProvider';
import { motionEnabled, spring } from '../../utils/motion';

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

const TabItem: React.FC<{ tab: (typeof TABS)[number]; focused: boolean; onPress: () => void }> = ({ tab, focused, onPress }) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const lift = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    if (motionEnabled()) {
      spring(lift, focused ? 1 : 0).start();
    } else {
      lift.setValue(focused ? 1 : 0);
    }
  }, [focused, lift]);
  return (
    <Pressable style={styles.item} onPress={onPress} accessibilityRole="tab" accessibilityState={{ selected: focused }} accessibilityLabel={tab.label}>
      {/* The active tab: a soft crimson pill grows out behind the icon. */}
      <View style={styles.iconWrap}>
        <Animated.View style={[styles.pill, { opacity: lift, transform: [{ scaleX: lift.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] }]} />
        <AppIcon name={tab.icon} size={22} color={focused ? themeColor.appColor : themeColor.textMuted} strokeWidth={focused ? 2.1 : 1.75} />
      </View>
      <AppText variant="caption" bold={focused} tone={focused ? undefined : 'muted'} style={[styles.label, focused && { color: themeColor.brandText }]}>
        {tab.label}
      </AppText>
    </Pressable>
  );
};

// Exported for the edge-to-edge test.
export const TabBar = ({ state, navigation }: BottomTabBarProps) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const insets = useSafeAreaInsets();

  return (
    // The page colour behind the bar fills its rounded top corners (the navigator's own background is always light).
    <View style={{ backgroundColor: themeColor.background }}>
    {/* Android too: edge-to-edge (Android 15+) draws the system buttons over the app, insets.bottom is 0 where it does not. */}
    <View style={[styles.bar, { paddingBottom: insets.bottom }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const tab = TABS.find(t => t.name === route.name)!;
        const focused = state.index === index;
        return (
          <TabItem
            key={route.key}
            tab={tab}
            focused={focused}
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
