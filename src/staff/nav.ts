import { useMemo } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { MFI_ROUTES } from '../common/utils/const';
import { may } from '../reduxSaga/Helper/branch/branchHelper';
import { useAppSelector } from '../reduxSaga/Store';

/** The staff's bottom tabs, one screen of the app's stack (like the agent's `MainApp`). */
export const STAFF_APP = 'StaffApp';
/** A staff screen's key ('approvals', 'loan', ...) as a route of the app's stack, and as a tab of the staff's bottom bar. */
export const staffRoute = (key: string) => `Staff:${key}`;
export const staffTab = (key: string) => `StaffTab:${key}`;

/**
 * Menu keys (94) whose screen is the agent's own: customers, the customer's file, centers, groups and the loan card are the same
 * screens for the branch; their New, Collect and Deposit buttons follow the server's fields.
 */
export const AGENT_SCREEN: Record<string, { route: string; params?: object }> = {
  customers: { route: MFI_ROUTES.CUSTOMERS },
  centers: { route: MFI_ROUTES.CENTERS },
  payouts: { route: MFI_ROUTES.PAYOUTS },
  overdue: { route: MFI_ROUTES.COLLECT, params: { view: 'overdue' } },
  // Running loans: the list of 59 with all its views (all, today, upcoming).
  runningLoans: { route: MFI_ROUTES.COLLECT, params: { view: 'all' } },
};

/**
 * Moves between the staff screens by key. `open` is the one to use for a screen that may stand in the bottom bar:
 * it goes to that tab for a person who has it there, and opens it over the screen for everybody else.
 */
export const useStaffNav = () => {
  const navigation = useNavigation<any>();
  const tabs = useAppSelector(s => s.branch.menu?.tabs);
  // An agent with a line of the branch (leads) opens its screens over the agent's own tabs: the staff's bottom bar is not theirs.
  const field = useAppSelector(s => s.branch.menu?.home === 'FIELD');
  const money = useAppSelector(s => may(s.branch.menu, 'collections:read'));
  return useMemo(() => {
    const onBar = (key: string) => !field && (key === 'home' || key === 'more' || !!tabs?.includes(key));
    const push = (key: string, params?: object) => {
      const agent = AGENT_SCREEN[key];
      if (!agent) return navigation.push(staffRoute(key), params);
      return navigation.push(agent.route, { ...agent.params, ...params });
    };
    const tab = (key: string, params?: object) => navigation.popTo(STAFF_APP, { screen: staffTab(key), params });
    return {
      push,
      tab,
      onBar,
      open: (key: string, params?: object) => (field && (key === 'home' || key === 'more') ? navigation.popTo('MainApp') : onBar(key) ? tab(key, params) : push(key, params)),
      replace: (key: string, params?: object) => navigation.replace(staffRoute(key), params),
      back: () => navigation.canGoBack() && navigation.goBack(),
      /** A customer's file and a loan card are the agent's screens. */
      customer: (customerId: number) => navigation.push(MFI_ROUTES.CUSTOMER_ONBOARDING, { customerId }),
      /** The agent's New customer (89, 90, 5). */
      newCustomer: (mobile?: string) => navigation.push(MFI_ROUTES.NEW_CUSTOMER, mobile ? { mobile } : undefined),
      /** Without the right to see the money (collections:read) the loan card does not open: the customer's file does. */
      loanCard: (loanId: number, customerId?: number) => (money || !customerId ? navigation.push(MFI_ROUTES.LOAN_ACCOUNT, { loanId }) : navigation.push(MFI_ROUTES.CUSTOMER_ONBOARDING, { customerId })),
    };
  }, [navigation, tabs, field, money]);
};

/** True when this screen is one of the bottom tabs: it then has no Back. */
export const useInTab = () => useRoute().name.startsWith('StaffTab:');
