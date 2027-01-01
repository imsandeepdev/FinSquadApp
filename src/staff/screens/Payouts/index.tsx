import React from 'react';
import { View } from 'react-native';
import { formatINR, formatMoney } from '../../../common/utils/format';
import { useRead } from '../../api';
import { agoWord, sum } from '../../data/time';
import { Empty, End, List, Load, Page, PersonRow, Title, layout, whole } from '../../kit';
import { useStaffNav } from '../../nav';

/** `state` of 111, in the order of the work. */
const PARTS = [
  [['READY'], 'To request', 'warning'], [['REQUESTED'], 'To approve', 'info'], [['RETRY'], 'Failed', 'danger'], [['SENT', 'CHECKING'], 'With the bank', 'info'], [['PAPERS'], 'Papers pending', 'neutral'],
] as const;
const OWN: Record<string, string> = { REQUESTED: 'You asked for it: someone else approves it', SANCTIONED: 'You approved this loan: someone else pays it', FILED: 'Your customer: someone else pays it' };

/** 111. Approved loans until the money is paid, by where they stand, and those that are paid. */
const Payouts: React.FC = () => {
  const nav = useStaffNav();
  const read = useRead('fetchPayouts');
  return (
    <Page title="Payouts" sub="Approved loans" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {payouts => (
          <>
            {PARTS.map(([states, title, tone]) => {
              const of = payouts.items.filter(p => (states as readonly string[]).includes(p.state));
              if (!of.length) return null;
              return (
                <View key={title} style={layout.field}>
                  <Title right={whole(sum(of, p => p.loanAmount))}>{title}</Title>
                  <List>
                    {of.map(p => (
                      <PersonRow
                        key={p.applicationId}
                        name={p.name}
                        lines={[p.text || [p.group, p.center].filter(Boolean).join(', ')]}
                        badLine={p.ownHand ? OWN[p.ownHand] ?? 'Someone else approves it' : null}
                        right={<End amount={p.netAmount != null ? formatMoney(p.netAmount) : formatINR(p.loanAmount)} chip={{ label: `${p.done} of ${p.total}`, tone }} />}
                        onPress={() => nav.push('payout', { id: p.applicationId })}
                      />
                    ))}
                  </List>
                </View>
              );
            })}
            {payouts.toMatch?.length ? (
              <View style={layout.field}>
                <Title right={payouts.toMatch.length}>To match with the bank</Title>
                <List>
                  {payouts.toMatch.map(p => (
                    <PersonRow
                      key={p.applicationId}
                      name={p.name}
                      lines={[[p.group, p.center].filter(Boolean).join(', '), 'Paid: check it against the bank statement']}
                      right={<End amount={p.netAmount != null ? formatMoney(p.netAmount) : formatINR(p.loanAmount)} chip={{ label: 'To match', tone: 'warning' }} />}
                      onPress={() => nav.push('payout', { id: p.applicationId })}
                    />
                  ))}
                </List>
              </View>
            ) : null}
            {payouts.paid.length ? (
              <View style={layout.field}>
                <Title right={payouts.paid.length}>Paid</Title>
                <List>
                  {payouts.paid.map(p => (
                    <PersonRow
                      key={p.applicationId}
                      name={p.name}
                      lines={[[p.group, p.center].filter(Boolean).join(', '), p.utr ? `Reference ${p.utr}` : null]}
                      right={<End amount={p.netAmount != null ? formatMoney(p.netAmount) : formatINR(p.loanAmount)} chip={p.paidAt ? { label: agoWord(p.paidAt).replace(' ago', ''), tone: 'success' } : undefined} />}
                      onPress={p.loanAccountId ? () => nav.loanCard(p.loanAccountId!, p.customerId) : undefined}
                      chevron={false}
                    />
                  ))}
                </List>
              </View>
            ) : null}
            {!payouts.items.length && !payouts.paid.length && !payouts.toMatch?.length ? <Empty good>No approved loan waits for its payout.</Empty> : null}
          </>
        )}
      </Load>
    </Page>
  );
};
export default Payouts;
