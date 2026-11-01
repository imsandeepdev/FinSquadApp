import { formatINR } from '../../../../utils/format';
import { DEMO_LOAN } from '../../mock';
import { LAXMI } from '../const';
import { grtSlotOf } from '../GrtRequests/const';
import type { CreatedGroup } from '../groupStore';
import { GrtGroup } from './types';

export const GROUP_CHECKS = [
  'All members present',
  'Meeting at the center · 40 m',
  'Leader and Secretary confirmed',
  'No close relatives',
  'Members live within 1 km',
  'Pledge understood by all',
];

export const YES_NO = [
  { label: 'Yes', value: 'yes' },
  { label: 'No', value: 'no' },
];

/** Fewer members than this passing = the group fails. */
export const MIN_PASSING = 4;
export const ATTEMPTS_LEFT = '1 of 2';
export const DEFAULT_FAIL_REASON = 'Could not explain the joint liability';
export const REMARKS = 'All know amount and meeting day';

const ALL_YES = GROUP_CHECKS.map(() => true);

const LAXMI_GRT: GrtGroup = {
  name: LAXMI.name,
  centre: LAXMI.center,
  date: 'Tue 03 Nov 2026',
  reGrtFrom: 'Tue 10 Nov 2026',
  checks: ALL_YES,
  members: [
    { name: 'Sunita Devi', detail: `Knows ${formatINR(DEMO_LOAN.emi)} · monthly · 2nd Tue`, pass: true },
    { name: 'Kamla Yadav', detail: `Knows ${formatINR(1322)} · monthly · 2nd Tue`, pass: true },
    { name: 'Rekha Bind', detail: '5 of 5 answers yes', pass: true },
    { name: 'Pushpa Maurya', detail: '5 of 5 answers yes', pass: true },
    { name: 'Geeta Nishad', detail: '5 of 5 · house visited', pass: true },
  ],
};

/** Mockup 155: Kaveri JLG-2 failed on Fri 30 Oct with 3 of 5 passing. */
const KAVERI_GRT: GrtGroup = {
  name: 'Kaveri JLG-2',
  centre: 'Kothi Center 02',
  date: 'Fri 30 Oct 2026',
  reGrtFrom: 'Fri 06 Nov 2026',
  checks: GROUP_CHECKS.map((_, i) => i !== 0),
  members: [
    { name: 'Radha Kori', detail: '5 of 5 answers yes', pass: true },
    { name: 'Shanti Pal', detail: '5 of 5 answers yes', pass: true },
    { name: 'Sunaina Yadav', detail: '5 of 5 answers yes', pass: true },
    { name: 'Babita Verma', detail: '2 of 5 answers yes', pass: false, failReason: 'Could not say her instalment; purpose not credible' },
    { name: 'Nirmala Devi', detail: 'Absent', pass: false, failReason: 'Absent — every member must attend' },
  ],
};

export const GRT_GROUPS = { pass: LAXMI_GRT, fail: KAVERI_GRT };

/** The GRT sheet of a group made on the phone: everyone present and answering well; the Branch Manager changes what differs. */
export const madeGroupGrt = (g: CreatedGroup): GrtGroup => ({
  name: g.name,
  centre: 'Not in a center yet',
  date: grtSlotOf(g).split(' · ')[0] || 'GRT day',
  reGrtFrom: 'a later day',
  checks: ALL_YES,
  members: g.members.map(m => ({ name: m.name, detail: '5 of 5 answers yes', pass: true })),
});
