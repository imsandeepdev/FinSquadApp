import type { StatusChipProps } from '../../../../common/components/StatusChip';
import { formatINR } from '../../../../common/utils/format';
import { DEMO_LOAN, OFFICER, PEOPLE } from '../../mock';
import { MEETING, MEMBERS } from '../const';
import { CollectMember } from '../types';

type Chip = Pick<StatusChipProps, 'label' | 'tone' | 'icon' | 'dashed'>;

export const CHIPS = {
  paid: { label: 'Paid', tone: 'success', icon: 'shieldCheck' },
  partial: { label: 'Partial', tone: 'warning', icon: 'clock' },
  due: { label: 'Due', tone: 'neutral', icon: 'clock', dashed: true },
} satisfies Record<string, Chip>;

export interface Payment {
  ref: string;
  when: string;
  amount: number;
}

export interface Account {
  name: string;
  loanId: string;
  group: string;
  /** Fully repaid: no pay-off, the next step is a repeat loan. */
  closed?: boolean;
  /** Instalments paid so far (of DEMO_LOAN.instalments). */
  paid: number;
  emi: number;
  /** First four due dates (ScheduleSheet has the full 24 of the active demo loan). */
  scheduleDates: string[];
  /** The loan row the collect sheet opens with (none once the loan is closed). */
  member?: CollectMember;
  outstanding: number;
  overdue: number;
  nextDue: string;
  /** Chip on the first schedule rows; the rest show none. */
  chips: (keyof typeof CHIPS)[];
  payments: Payment[];
}

export const TERMS = 'Cash at center · monthly, 2nd Tuesday';

/** All on the 2nd Tuesday. */
const SCHEDULE_DATES = ['08 Dec 2026', '12 Jan 2027', '09 Feb 2027', '09 Mar 2027'];

const emi = formatINR(DEMO_LOAN.emi);

export const ACCOUNTS: Record<string, Account> = {
  sunita: {
    name: PEOPLE.sunita.name,
    loanId: DEMO_LOAN.loanId,
    group: `${PEOPLE.sunita.group} · ${MEETING.code}`,
    paid: 1,
    emi: DEMO_LOAN.emi,
    scheduleDates: SCHEDULE_DATES,
    member: { ...MEMBERS.sunita, emiNo: '2 of 24' },
    outstanding: 29014,
    overdue: 0,
    nextDue: `12 Jan 2027 · ${emi}`,
    chips: ['paid', 'due'],
    payments: [{ ref: 'RCT-260812-0007 · Cash', when: `08 Dec 2026, 10:24 · ${OFFICER.name}`, amount: DEMO_LOAN.emi }],
  },
  // Reached from the overdue list: the partial payment of mockups 190 / 191.
  geeta: {
    name: PEOPLE.geeta.name,
    loanId: 'LS2600816',
    group: `${PEOPLE.geeta.group} · ${MEETING.code}`,
    paid: 0,
    emi: DEMO_LOAN.emi,
    scheduleDates: SCHEDULE_DATES,
    member: { ...MEMBERS.geeta, prefill: undefined, due: 586, arrears: 586 },
    outstanding: 29600,
    overdue: 586,
    nextDue: `12 Jan 2027 · ${emi} + ₹586`,
    chips: ['partial', 'due'],
    payments: [{ ref: 'OFF-7F2A-0041 · Cash', when: `08 Dec 2026, 10:31 · ${OFFICER.name}`, amount: 1000 }],
  },
  // Repeat-eligible customer (RepeatLoan has the offer): cycle 1 is fully repaid.
  rani: {
    name: 'Rani Devi',
    loanId: 'LS2501144',
    group: 'Saraswati JLG-4 · BTP-C01',
    closed: true,
    paid: DEMO_LOAN.instalments,
    emi: 1322,
    scheduleDates: ['10 Dec 2024', '14 Jan 2025', '11 Feb 2025', '11 Mar 2025'],
    outstanding: 0,
    overdue: 0,
    nextDue: '24 Nov 2026',
    chips: ['paid', 'paid', 'paid', 'paid'],
    payments: [
      { ref: 'RCT-261124-0012 · Cash', when: `24 Nov 2026, 09:12 · ${OFFICER.name}`, amount: 1322 },
      { ref: 'RCT-261110-0009 · Cash', when: `10 Nov 2026, 09:05 · ${OFFICER.name}`, amount: 1322 },
    ],
  },
};
