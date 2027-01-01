/** Notifications (77): icon, the screen a line opens, and the "Today" / "Earlier" split. */
import type { IconName } from '../../../common/components';
import { MFI_ROUTES } from '../../../common/utils/const';
import { AgentNotification, NotificationKind } from '../../TypeRequest/home/homeTypes';

const ICONS: Record<NotificationKind, IconName> = { CREDIT: 'shieldCheck', PAYOUT: 'banknote', PAYMENT: 'receipt', PAPERS: 'file', CASH: 'wallet', GROUP: 'users', BRANCH: 'bell', LEAD: 'userPlus' };

/** A kind this app does not know yet still gets a line: the bell. */
export const notificationIcon = (kind: string): IconName => ICONS[kind as NotificationKind] ?? 'bell';

/** Where a tap leads (`opens`); with `customerId` her file is loaded first, then `route` or else her next step; null = nothing to open. */
export const notificationTarget = (n: AgentNotification): { route: string; params?: object } | { customerId: number; route?: string } | null => {
  switch (n.opens) {
    case 'APPLICATION':
      // Her file is loaded first: the status screen reads what to fix from it.
      return n.customerId ? { customerId: n.customerId, route: MFI_ROUTES.APPLICATION_STATUS } : null;
    case 'CUSTOMER':
      return n.customerId ? { customerId: n.customerId } : null;
    case 'LOAN':
      return n.loanId ? { route: MFI_ROUTES.LOAN_ACCOUNT, params: { loanId: n.loanId } } : null;
    case 'GROUP':
      return n.groupId ? { route: MFI_ROUTES.GROUP, params: { groupId: n.groupId } } : null;
    case 'CASH':
      return { route: MFI_ROUTES.CASH };
    case 'LEAD':
      // The staff's lead screen (148); the route's name is `staffRoute('lead')`, written out here so the helper does not import a screen.
      return n.leadId ? { route: 'Staff:lead', params: { id: n.leadId } } : null;
    default:
      return null;
  }
};

/** Newest first as the server sends them, under "Today" and "Earlier" (from `at`). */
export const notificationGroups = (items: AgentNotification[], now = new Date()) => {
  const today = items.filter(n => new Date(n.at).toDateString() === now.toDateString());
  const earlier = items.filter(n => !today.includes(n));
  return [{ title: 'Today', items: today }, { title: 'Earlier', items: earlier }].filter(g => g.items.length);
};
