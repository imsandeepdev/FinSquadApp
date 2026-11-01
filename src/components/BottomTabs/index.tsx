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
import { getStyles } from './styles';
import { useTheme } from '../../utils/provider/themeProvider';
import { motionEnabled, spring } from '../../utils/motion';
import { responsiveSize } from '../../res';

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
    <Pressable style={styles.item} onPress={onPress}>
      <Animated.View style={{ transform: [{ translateY: lift.interpolate({ inputRange: [0, 1], outputRange: [0, -2] }) }, { scale: lift.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
        <AppIcon name={tab.icon} size={24} color={focused ? themeColor.appColor : themeColor.textMuted} strokeWidth={focused ? 2 : 1.75} />
      </Animated.View>
      <AppText variant="caption" bold={focused} tone={focused ? 'default' : 'muted'} style={{ fontSize: 12 }}>
        {tab.label}
      </AppText>
    </Pressable>
  );
};

const TabBar = ({ state, navigation }: BottomTabBarProps) => {
  const { theme: { themeColor } } = useTheme();
  const styles = getStyles(themeColor);
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const placed = useRef(false);
  const slot = width / state.routes.length;
  const barW = responsiveSize(28);

  useEffect(() => {
    if (!slot) {
      return;
    }
    const to = state.index * slot + (slot - barW) / 2;
    if (!placed.current || !motionEnabled()) {
      x.setValue(to);
      placed.current = true;
    } else {
      spring(x, to).start();
    }
  }, [state.index, slot, barW, x]);

  return (
    <View
      style={[styles.bar, { paddingBottom: Platform.OS === 'ios' ? insets.bottom : 0 }]}
      onLayout={e => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.indicator, { left: 0, transform: [{ translateX: x }] }]} />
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
