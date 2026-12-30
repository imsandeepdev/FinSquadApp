import React, { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { AppText, ListRow, SectionCard, StatusChip } from '../../../../common/components';
import { fromApiDate } from '../../../../reduxSaga/Helper/common/apiHelper';
import { formatMoney } from '../../../../common/utils/format';
import { payoutRequests } from '../../../../reduxSaga/Slice/payout/payoutSlice';
import { CustomerLoan, CustomerLoanStatus } from '../../../../reduxSaga/TypeRequest/payout';
import { responsiveSize as rs } from '../../../../common/res';
import { usePayoutApi } from '../../useStageApi';

const STATUS: Record<CustomerLoanStatus, { label: string; tone: 'success' | 'danger' | 'info' | 'neutral' }> = {
  RUNNING: { label: 'Running', tone: 'success' },
  OVERDUE: { label: 'Overdue', tone: 'danger' },
  APPROVED: { label: 'Approved', tone: 'info' },
  PAID_OUT: { label: 'Paid out', tone: 'info' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
};

/** Outstanding and overdue, left out while there is no loan account (null is not 0). */
const line = (l: CustomerLoan) =>
  [
    l.outstanding != null ? `${formatMoney(l.outstanding)} left` : null,
    l.overdue ? `${formatMoney(l.overdue)} overdue` : null,
    l.nextDueDate ? `next ${fromApiDate(l.nextDueDate)}` : null,
    l.officer,
  ].filter(Boolean).join(' · ');

/** The loans the customer already has (40), with any officer, and what other lenders report. Hidden while there are neither. */
const CustomerLoans: React.FC<{ customerId: number }> = ({ customerId }) => {
  const { dispatch, payout } = usePayoutApi();
  useFocusEffect(
    useCallback(() => {
      dispatch(payoutRequests.fetchLoans(customerId));
    }, [dispatch, customerId]),
  );
  const loans = payout.loans?.customerId === customerId ? payout.loans : null;
  const other = loans?.otherLenders;
  // A first loan with LoanSetu still shows what other lenders report.
  if (!loans || (!loans.items.length && !other?.lenders)) return null;
  return (
    <SectionCard title="Loans she already has" icon="banknote" titleStyle="bold" flush meta={loans.items.length ? `${loans.totals.running} running` : undefined}>
      {loans.items.map((l, i) => (
        <ListRow
          key={l.applicationId}
          divider={i > 0}
          title={`${l.product} · ${formatMoney(l.amount)}`}
          subtitle={line(l) || l.applicationNo}
          right={<StatusChip size="sm" label={STATUS[l.status]?.label ?? l.status} tone={STATUS[l.status]?.tone ?? 'neutral'} />}
        />
      ))}
      {other && other.lenders > 0 ? (
        <AppText variant="xs" tone="muted" style={{ padding: rs(14) }}>
          {`Other lenders: ${other.lenders} · ${formatMoney(other.outstanding)} left · report of ${fromApiDate(other.checkedAt)}`}
        </AppText>
      ) : null}
    </SectionCard>
  );
};

export default CustomerLoans;
