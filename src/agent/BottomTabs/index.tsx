import React from 'react';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import HomeScreen from '../screens/Shell/Home';
import CustomersScreen from '../screens/Shell/Customers';
import CentersScreen from '../screens/Center/Centers';
import CollectScreen from '../screens/Repayment/Collect';
import MoreScreen from '../screens/Shell/More';
import SharedTabBar, { TabItemDef } from '../../common/components/TabBar';

/**
 * Microfinance (JLG) agent shell: Home · Customers · Centers · Collect · More.
 * The bar itself is shared (`common/components/TabBar`); the staff of the branch have their own tab set in `src/staff/StaffTabs`.
 */
import { useMenuRefresh } from '../../common/utils/hooks/useMenuRefresh';
const TABS: (TabItemDef & { component: React.ComponentType<any> })[] = [
  { name: 'Home', label: 'Home', icon: 'home', component: HomeScreen },
  { name: 'Customers', label: 'Customers', icon: 'users', component: CustomersScreen },
  { name: 'Centers', label: 'Centers', icon: 'mapPin', component: CentersScreen },
  { name: 'Collect', label: 'Collect', icon: 'wallet', component: CollectScreen },
  { name: 'More', label: 'More', icon: 'menu', component: MoreScreen },
];

const Tab = createBottomTabNavigator();

// Exported for the edge-to-edge test.
export const TabBar = (props: BottomTabBarProps) => <SharedTabBar {...props} tabs={TABS} />;

const BottomTabs: React.FC = () => {
  useMenuRefresh();
  return (
  <Tab.Navigator initialRouteName="Home" tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
    {TABS.map(t => (
      <Tab.Screen key={t.name} name={t.name} component={t.component} />
    ))}
  </Tab.Navigator>
  );
};

export default BottomTabs;
