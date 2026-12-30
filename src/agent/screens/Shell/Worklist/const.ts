import { MFI_ROUTES } from '../../../../common/utils/const';
import { PEOPLE, Person } from '../../mock';
import { EXTRA_PEOPLE } from '../extraPeople';
import { WorkRow, Worklist } from './types';

const step = (n: number) => `Step ${n} of 10`;
const STAGE = { kyc: 1, grt: 4, credit: 7 };

const credit = (key: string, p: Person, age: string, center = p.center!): WorkRow => ({
  name: p.name,
  ref: p.appId!,
  mobile: p.mobile,
  center,
  sub: `Next: wait for credit · ${step(STAGE.credit)}`,
  step: STAGE.credit,
  chip: { label: 'Credit', tone: 'review', icon: 'eye' },
  age,
  route: MFI_ROUTES.APPLICATION_STATUS,
  params: { person: key, scenario: 'awaiting' },
});

const kyc = (key: string, p: Person, sub: string, age: string, center: string): WorkRow => ({
  name: p.name,
  ref: p.id,
  mobile: p.mobile,
  center,
  sub: `Next: ${sub} · ${step(STAGE.kyc)}`,
  step: STAGE.kyc,
  chip: { label: 'KYC', tone: 'warning', icon: 'clock' },
  age,
  route: MFI_ROUTES.CUSTOMER_ONBOARDING,
  params: { person: key },
});

const grt = (group: string, time: string, next: string): WorkRow => ({
  name: group,
  ref: 'RMP-C04',
  center: 'RMP-C04',
  sub: `Next: ${next} · ${step(STAGE.grt)}`,
  step: STAGE.grt,
  chip: { label: 'GRT', tone: 'info', icon: 'calendar' },
  age: time,
  route: MFI_ROUTES.GROUP,
  params: { group, grt: 'requested' },
});

/** Worklists by `stage` route param (Home tiles and lifecycle grid). */
export const WORKLISTS: Record<string, Worklist> = {
  awaiting_credit: {
    title: 'Awaiting credit approval',
    unit: 'applications',
    rows: [
      credit('sunita', PEOPLE.sunita, '1 day'),
      credit('rekha', PEOPLE.rekha, '1 day'),
      credit('pushpa', PEOPLE.pushpa, '1 day'),
      credit('geeta', PEOPLE.geeta, '1 day'),
      {
        ...credit('kamla', PEOPLE.kamla, '2 days'),
        sub: `Next: fix what credit sent back · ${step(STAGE.credit)}`,
        chip: { label: 'Fix', tone: 'warning', icon: 'refresh' },
        params: { person: 'kamla', scenario: 'sentBack' },
      },
      // Mockup 118 counts 5 Rampur + 2 Sarai, so Meena is listed under Sarai here.
      credit('meena', PEOPLE.meena, '3 days', 'SRI-C03'),
      credit('usha', PEOPLE.usha, '3 days'),
    ],
  },
  kyc_pending: {
    title: 'KYC pending',
    unit: 'customers',
    rows: [
      kyc('savitri', PEOPLE.savitri, 'Aadhaar KYC', 'Yesterday', 'RMP-C04'),
      kyc('anita', PEOPLE.anita, 'live photo & face match', 'Yesterday', 'RMP-C04'),
      kyc('sarita', EXTRA_PEOPLE.sarita, 'customer consent', '2 days', 'RMP-C04'),
      kyc('kavita', EXTRA_PEOPLE.kavita, 'Aadhaar KYC', '2 days', 'SRI-C03'),
      kyc('guddi', EXTRA_PEOPLE.guddi, 'Voter ID & documents', '3 days', 'SRI-C03'),
    ],
  },
  grt_today: {
    title: 'GRT scheduled today',
    unit: 'groups',
    rows: [grt('Laxmi JLG-2', '10:30', 'Branch Manager runs the group test'), grt('Durga JLG-3', '14:00', 'training session CGT 3')],
  },
};
