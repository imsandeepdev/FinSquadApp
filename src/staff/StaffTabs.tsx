import React, { useMemo } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import CentersScreen from '../agent/screens/Center/Centers';
import CustomersScreen from '../agent/screens/Shell/Customers';
import { IconName } from '../common/components';
import { ICONS } from '../common/components/AppIcon/icons';
import TabBar from '../common/components/TabBar';
import { useMenuRefresh } from '../common/utils/hooks/useMenuRefresh';
import { menuItems, tabLabel } from '../reduxSaga/Helper/branch/branchHelper';
import { useAppSelector } from '../reduxSaga/Store';
import { staffTab } from './nav';
import { STAFF_BY_KEY } from './routes';

const Tab = createBottomTabNavigator();
/** Customers and centers are the agent's own tab screens: the branch sees the same lists, with the buttons the server allows. */
const TAB_SCREEN: Record<string, React.ComponentType<any>> = { ...STAFF_BY_KEY, customers: CustomersScreen, centers: CentersScreen };

/**
 * The staff's shell: Home, the tabs the menu names (API 94, up to three), Menu. A tab this app has no screen for is left out of
 * the bar: its line stays in the Menu with "Update the app". The bar is the one the agent has (`common/components/TabBar`).
 */
const StaffTabs: React.FC = () => {
  const menu = useAppSelector(s => s.branch.menu);
  useMenuRefresh();
  const tabs = useMemo(() => {
    const icon = (key: string): IconName => {
      const name = menuItems(menu).find(i => i.key === key)?.icon;
      return name && name in ICONS ? (name as IconName) : 'folder';
    };
    const middle = (menu?.tabs ?? []).filter(key => key in TAB_SCREEN).slice(0, 3).map(key => ({ key, label: tabLabel(menu, key), icon: icon(key) }));
    return [{ key: 'home', label: 'Home', icon: 'home' as IconName }, ...middle, { key: 'more', label: 'Menu', icon: 'menu' as IconName }].map(t => ({ ...t, name: staffTab(t.key) }));
  }, [menu]);
  return (
    <Tab.Navigator initialRouteName={staffTab('home')} tabBar={props => <TabBar {...props} tabs={tabs} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      {tabs.map(t => <Tab.Screen key={t.name} name={t.name} component={TAB_SCREEN[t.key]} />)}
    </Tab.Navigator>
  );
};

export default StaffTabs;
