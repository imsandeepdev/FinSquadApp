import React from 'react';
import { Card } from '../../../common/components';
import { formatINR } from '../../../common/utils/format';
import { useMenu, useRead } from '../../api';
import { many, monthWord } from '../../data/time';
import { Load, Meter, MoneyRow, Page, Title } from '../../kit';
import { Business as BusinessCard, Late } from '../Home';

/** Overdue belongs to who may see the money (121): nobody else asks for it. */
const Overdue: React.FC = () => {
  const money = useRead('fetchCollections').data;
  return money ? <Late summary={money.summary} /> : null;
};

/** 133. This month and today, then by agent and by scheme. `lastMonth` is last month up to the same day. */
const BusinessPage: React.FC = () => {
  const read = useRead('fetchBusiness');
  const { may } = useMenu();
  return (
    <Page title="Business" sub={monthWord()} onRefresh={read.reload} refreshing={read.loading && !!read.data}>
      <Load read={read}>
        {b => {
          const most = Math.max(1, ...b.agents.map(a => a.paidOut));
          const top = Math.max(1, ...b.schemes.map(s => s.amount));
          return (
            <>
              <BusinessCard business={b} />
              {b.agents.length ? (
                <>
                  <Title right="paid out this month">By agent</Title>
                  <Card>{b.agents.map(a => <MoneyRow key={a.id} name={a.name} right={formatINR(a.paidOut)} bar={<Meter share={a.paidOut / most} />} left={`${many(a.loans, 'loan')}, ${a.approved} approved`} end={many(a.customers, 'new customer')} />)}</Card>
                </>
              ) : null}
              {b.schemes.length ? (
                <>
                  <Title>By scheme</Title>
                  <Card>{b.schemes.map(s => <MoneyRow key={s.name} name={s.name} right={formatINR(s.amount)} bar={<Meter share={s.amount / top} />} left={many(s.loans, 'loan')} />)}</Card>
                </>
              ) : null}
              {may('collections:read') ? <Overdue /> : null}
            </>
          );
        }}
      </Load>
    </Page>
  );
};
export default BusinessPage;
