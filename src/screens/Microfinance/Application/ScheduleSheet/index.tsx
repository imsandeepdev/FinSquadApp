import React, { useMemo } from 'react';
import { View } from 'react-native';
import { AppButton, AppText, BottomSheet, Column, DataTable, InfoNote, StatusChip } from '../../../../components';
import { formatINR, formatNumber } from '../../../../utils/format';
import { ScheduleRow } from '../../../../reduxSaga/TypeRequest/loanTypes';
import { DEMO_LOAN } from '../../mock';
import { Frequency, buildQuote, dueDates, formatDay } from '../LoanApplication/utils';
import { BRANCH_HOLIDAYS, FIRST_DUE, SCHEDULE_LABEL } from './const';
import { styles } from './styles';

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Default to the demo loan (₹30,000 · 24 months · monthly). */
  amount?: number;
  tenureMonths?: number;
  frequency?: Frequency;
  /** The live loan's instalments: shown as they are, without due dates (the first one is known only after the payout). */
  schedule?: ScheduleRow[];
  /** Title and column names of the live schedule in the customer's language (36 `kfsText.schedule`). */
  labels?: { title: string; columns: string[] };
}

interface Row {
  n: number;
  due?: string;
  /** Set when a branch holiday moves the due date. */
  movedTo?: string;
  amount: string;
  principal: string;
  interest: string;
  balance: string;
}

const COLUMNS: Column<Row>[] = [
  { key: 'n', title: '#', flex: 1.6 },
  {
    key: 'due',
    title: 'Due',
    flex: 5.6,
    align: 'right',
    render: r =>
      r.movedTo ? (
        <View style={styles.due}>
          <AppText variant="xs" tone="muted" num style={styles.struck}>{r.due}</AppText>
          <AppText variant="xs" tone="warning" bold num>{r.movedTo}</AppText>
        </View>
      ) : (
        <AppText variant="xs" num>{r.due}</AppText>
      ),
  },
  { key: 'amount', title: 'EMI', flex: 3.6, align: 'right' },
  { key: 'principal', title: 'Principal', flex: 7.1, align: 'right' },
  { key: 'interest', title: 'Interest', flex: 6.3, align: 'right' },
  { key: 'balance', title: 'Balance', flex: 5.5, align: 'right' },
];

const LIVE_COLUMNS = COLUMNS.filter(c => c.key !== 'due');

/** Repayment schedule sheet (S33): every instalment, due on the center's meeting days, holiday shift marked. */
const ScheduleSheet: React.FC<Props> = ({
  visible,
  onClose,
  amount = DEMO_LOAN.amount,
  tenureMonths = DEMO_LOAN.tenureMonths,
  frequency = 'monthly',
  schedule,
  labels,
}) => {
  const { total, rows } = useMemo(() => {
    if (schedule) {
      const live: Row[] = schedule.map(r => ({
        n: r.no,
        amount: formatNumber(r.instalment),
        principal: formatNumber(r.principal),
        interest: formatNumber(r.interest),
        balance: formatNumber(r.balance),
      }));
      return { total: schedule.reduce((t, r) => t + r.instalment, 0), rows: live };
    }
    const q = buildQuote(amount, tenureMonths, frequency);
    const dates = dueDates(FIRST_DUE, frequency, q.count);
    const tableRows: Row[] = q.rows.map((r, i) => {
      const holiday = BRANCH_HOLIDAYS.find(h => h.date.getTime() === dates[i].getTime());
      return {
        n: r.n,
        due: formatDay(dates[i]),
        movedTo: holiday ? formatDay(holiday.movedTo) : undefined,
        amount: formatNumber(r.amount),
        principal: formatNumber(r.principal),
        interest: formatNumber(r.interest),
        balance: formatNumber(r.balance),
      };
    });
    return { total: q.total, rows: tableRows };
  }, [amount, tenureMonths, frequency, schedule]);

  const note = BRANCH_HOLIDAYS.find(h => rows.some(r => r.movedTo === formatDay(h.movedTo)))?.note;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={labels?.title ?? 'Repayment schedule'}
      meta={`${formatINR(amount)} · ${tenureMonths} mo`}
      maxHeight={0.95}
      footer={<AppButton variant="secondary" title="Close" onPress={onClose} />}>
      <View style={styles.chips}>
        <StatusChip label={schedule ? `${rows.length} instalments` : SCHEDULE_LABEL[frequency]} icon="calendar" keepCase />
        <StatusChip label={`Total ${formatINR(total)}`} icon="banknote" keepCase />
      </View>
      <DataTable
        columns={schedule ? LIVE_COLUMNS.map((c, i) => ({ ...c, title: labels?.columns[i] ?? c.title })) : COLUMNS}
        rows={rows}
        rowTone={r => (r.movedTo ? 'warning' : undefined)}
      />
      {note ? <InfoNote icon="calendar" tone="warning">{note}</InfoNote> : null}
      <InfoNote icon="info">Amounts rounded to the rupee · the last instalment absorbs the rounding</InfoNote>
    </BottomSheet>
  );
};

export default ScheduleSheet;
