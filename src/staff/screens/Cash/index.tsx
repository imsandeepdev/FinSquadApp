import React from 'react';
import { Card } from '../../../common/components';
import { formatMoney } from '../../../common/utils/format';
import { BranchDeposit } from '../../../reduxSaga/TypeRequest/branch';
import { useRead } from '../../api';
import { agoWord } from '../../data/time';
import { End, List, Load, Page, Row, Title } from '../../kit';
import { useStaffNav } from '../../nav';
import { CashAgents, CashWay } from '../Home';

const STATE: Record<string, { tone: 'warning' | 'success' | 'danger'; label: string }> = { PENDING: { tone: 'warning', label: 'To verify' }, VERIFIED: { tone: 'success', label: 'Verified' }, REJECTED: { tone: 'danger', label: 'Rejected' } };

const Deposits: React.FC<{ title: string; of: BranchDeposit[] }> = ({ title, of }) => {
  const nav = useStaffNav();
  if (!of.length) return null;
  return (
    <>
      <Title right={of.length}>{title}</Title>
      <List>
        {of.map(d => (
          <Row
            key={d.id}
            icon={d.to === 'BANK' ? 'bank' : 'building'}
            tone="info"
            title={d.officer.name}
            subtitle={`${d.to === 'BANK' ? 'Bank' : 'Branch cashier'}, ${agoWord(d.depositedAt)}`}
            right={<End amount={formatMoney(d.amount)} chip={STATE[d.status] ?? { tone: 'warning', label: d.status }} />}
            onPress={() => nav.push('deposit', { id: d.id })}
          />
        ))}
      </List>
    </>
  );
};

/** 125. Cash from the agents to the branch: what they hold, what waits to be counted, what is verified. */
const Cash: React.FC = () => {
  const read = useRead('fetchCash');
  return (
    <Page title="Cash and deposits" sub="From agents to the branch" onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {cash => (
          <>
            <Card><CashWay cash={cash} /></Card>
            <Title>With the agents</Title>
            <Card><CashAgents cash={cash} /></Card>
            <Deposits title="To verify" of={cash.waiting} />
            <Deposits title="Checked lately" of={cash.recent} />
          </>
        )}
      </Load>
    </Page>
  );
};
export default Cash;
