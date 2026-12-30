import React from 'react';
import { AppButton, AppText, Callout, KeyValueList, SectionCard } from '../../../../../common/components';
import { formatINR } from '../../../../../common/utils/format';
import { ApplicationFlag, LoanQuote } from '../../../../../reduxSaga/TypeRequest/loan';

interface Props {
  quote: LoanQuote;
  /** CO_APPLICANT_DIFFERS and the like: warnings, the form is saved. */
  flags: ApplicationFlag[];
  onSchedule: () => void;
}

/** The server's price of the saved form (20 `quote`): instalment, full cost, what she gets in hand, APR. */
const QuoteResult: React.FC<Props> = ({ quote: q, flags, onSchedule }) => {
  const last = q.lastInstalment && q.lastInstalment !== q.instalment ? ` · last ${formatINR(q.lastInstalment)}` : '';
  return (
    <>
      {flags.map(f => <Callout key={f.code} tone="warning" icon="alert" description={f.message} />)}
      <SectionCard title={q.instalmentLabel} icon="banknote" titleStyle="bold">
        <AppText variant="display" num>{formatINR(q.instalment)}</AppText>
        <AppText variant="xs" tone="muted">{`× ${q.instalments}${last}`}</AppText>
        <KeyValueList
          divided
          items={[
            { label: 'Loan amount', value: formatINR(q.amount) },
            { label: 'Interest', value: `${formatINR(q.totalInterest)} · ${q.roi}%` },
            { label: 'Total to repay', value: formatINR(q.totalRepayable), bold: true },
            ...q.feeLines.map(f => ({ label: f.name, value: `${formatINR(f.total)}${f.gst ? ' incl. GST' : ''}` })),
            { label: 'She gets in hand', value: formatINR(q.netDisbursal), bold: true, tone: 'success' as const },
            { label: 'APR', value: `${q.apr}%` },
          ]}
        />
        {q.schedule?.length ? <AppButton variant="secondary" icon="calendar" title="View repayment schedule" onPress={onSchedule} /> : null}
      </SectionCard>
    </>
  );
};

export default QuoteResult;
