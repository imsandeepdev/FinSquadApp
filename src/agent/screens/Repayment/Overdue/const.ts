import { MEMBERS } from '../const';
import { CollectMember } from '../types';

export const CONTACT_RULE = 'Contact only in the allowed hours. Be respectful; never pressure the member or the group.';

export const BUCKETS = [
  { label: 'All', value: 'all' },
  { label: '1–30', value: '1-30' },
  { label: '31–60', value: '31-60' },
  { label: '61–90', value: '61-90' },
  { label: '90+', value: '90+' },
];

/** "Record visit / promise" opens the collect sheet with nothing collected. */
const promiseOnly = (m: CollectMember): CollectMember => ({ ...m, prefill: { collected: '0' } });

export interface OverdueRow {
  center: string;
  /** DPD bucket; today's partials and absentees are only under All. */
  bucket?: string;
  dpd: string;
  detail: string;
  promise: { label: string; broken?: boolean };
  /** Loan account to open when the card is tapped (only Geeta has one in the demo). */
  account?: string;
  member: CollectMember;
}

export const ROWS: OverdueRow[] = [
  {
    center: 'RMP-C04',
    bucket: '1-30',
    dpd: '27 DPD',
    detail: '1 missed · last paid 13 Oct',
    promise: { label: 'Broken · 18 Nov', broken: true },
    member: promiseOnly({
      name: 'Sarla Devi',
      mobile: '9415622018',
      group: 'Laxmi JLG-1',
      loanId: 'LS2600803',
      principal: 30000,
      emiNo: '3 of 24',
      emiAmount: 1586,
      due: 1586,
      arrears: 1586,
    }),
  },
  {
    center: 'RMP-C04',
    dpd: 'Partial',
    detail: 'Paid ₹1,000 today',
    promise: { label: 'Open · Fri 11 Dec' },
    account: 'geeta',
    member: promiseOnly({ ...MEMBERS.geeta, due: 586, arrears: 586 }),
  },
  {
    center: 'RMP-C04',
    dpd: 'Absent',
    detail: 'Not paid today',
    promise: { label: 'Open · Thu 10 Dec' },
    member: promiseOnly(MEMBERS.pushpa),
  },
  {
    // Audit fix: Usha is in Sita JLG-1 · SRI-C03 (not Rampur) with 27 DPD.
    center: 'SRI-C03',
    bucket: '1-30',
    dpd: '27 DPD',
    detail: '1 missed · partial today',
    promise: { label: 'Broken · 02 Dec', broken: true },
    member: promiseOnly(MEMBERS.usha),
  },
];
