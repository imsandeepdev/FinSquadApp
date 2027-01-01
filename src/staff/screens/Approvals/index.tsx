import React, { useState } from 'react';
import { Callout } from '../../../common/components';
import { taskInfo } from '../../../reduxSaga/Helper/branch/branchHelper';
import { useRead } from '../../api';
import { many } from '../../data/time';
import { Empty, Kinds, Load, Page, TaskCard, Title } from '../../kit';
import { ActivityList } from '../Home';

export { LoanFile } from './LoanFile';
export { GroupTest, HoldTest } from './GroupTest';
export { PayoutFile } from './PayoutFile';
export { Collection, Deposit, AutopayToday } from './Money';
export { Phones, StaffKycFile } from './People';

/** 101. Everything that waits for this person, the oldest first, and what they decided today. Their own work never comes to them. */
export const Approvals: React.FC<{ route: { params?: { kind?: string } } }> = ({ route }) => {
  const [kind, setKind] = useState(route.params?.kind ?? '');
  const read = useRead('fetchApprovals');
  const tasks = read.data?.items ?? [];
  const shown = tasks.filter(t => !kind || taskInfo(t).label === kind);
  return (
    <Page title="Approvals" sub={read.data ? many(tasks.length, 'item') : undefined} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {a => (
          <>
            {a.failed.length ? <Callout tone="warning" title="Some approvals could not be loaded" description={a.failed.join(', ')} action={{ label: 'Try again', onPress: read.reload }} /> : null}
            <Kinds tasks={tasks} value={kind} onChange={setKind} />
            {shown.map(t => <TaskCard key={`${t.type}${t.id}`} t={t} />)}
            {!shown.length ? <Empty good>No approval is pending.</Empty> : null}
            {a.done.length > 0 ? (<><Title right={a.done.length}>Completed today</Title><ActivityList items={a.done} /></>) : null}
          </>
        )}
      </Load>
    </Page>
  );
};
