import { MFI_ROUTES } from '../../../../utils/const';
import { DEMO_LOAN, PEOPLE, Person } from '../../mock';
import { EXTRA_PEOPLE } from '../extraPeople';
import { AppFilter, ApplicationRow, OnboardingRow } from './types';

export const PRODUCT = DEMO_LOAN.product;
export const APPLICATION_PRODUCT = `${DEMO_LOAN.product} · ${DEMO_LOAN.tenureMonths} mo`;

export const SEGMENTS = [
  { label: 'Onboarding', value: 'onboarding' },
  { label: 'Applications', value: 'applications' },
];

export const FILTERS: { label: string; value: AppFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Draft', value: 'draft' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Sent back', value: 'sentBack' },
  { label: 'Sanctioned', value: 'sanctioned' },
];

const onboarding = (
  key: string,
  p: Person,
  r: Pick<OnboardingRow, 'chip' | 'amount' | 'product' | 'score' | 'step' | 'stage' | 'date' | 'route'> & { params?: object },
): OnboardingRow => ({
  key,
  name: p.name,
  mobile: p.mobile,
  id: p.id,
  search: `${p.name} ${p.mobile} ${p.id} ${p.appId ?? ''}`.toLowerCase(),
  params: { person: key },
  ...r,
});

export const ONBOARDING: OnboardingRow[] = [
  onboarding('sunita', PEOPLE.sunita, {
    chip: { label: 'KYC verified', tone: 'success', icon: 'shieldCheck' },
    amount: 30000, product: PRODUCT, score: 742, step: 2, stage: 'Laxmi JLG-2 · RMP-C04', date: '26 Oct',
    route: MFI_ROUTES.APPLICATION_HUB,
  }),
  onboarding('geeta', PEOPLE.geeta, {
    chip: { label: 'CB pending', tone: 'warning', icon: 'clock' },
    amount: 30000, product: PRODUCT, score: 718, step: 4, stage: 'Laxmi JLG-2 · refresh credit check', date: '27 Oct',
    route: MFI_ROUTES.GROUP,
  }),
  onboarding('savitri', PEOPLE.savitri, {
    chip: { label: 'Pending sync', tone: 'neutral', icon: 'dashed', dashed: true },
    product: 'Captured offline', score: null, step: 1, stage: 'Aadhaar KYC next', date: 'Yesterday',
    route: MFI_ROUTES.CUSTOMER_ONBOARDING,
  }),
  onboarding('asha', EXTRA_PEOPLE.asha, {
    chip: { label: 'Active loan', tone: 'success', icon: 'checkCircle' },
    amount: 40000, product: 'Cycle 2', score: 781, step: 10, stage: 'Laxmi JLG-1 · on time', date: '10 Nov',
    route: MFI_ROUTES.LOAN_ACCOUNT,
  }),
  // A finished loan: Loan account opens the closed view with "Repeat loan" enabled.
  onboarding('rani', EXTRA_PEOPLE.rani, {
    chip: { label: 'Closed loan', tone: 'neutral', icon: 'checkCircle' },
    amount: 30000, product: 'Cycle 1 · 24 of 24 paid', score: 764, step: 10, stage: 'Repeat eligible', date: '30 Nov',
    route: MFI_ROUTES.LOAN_ACCOUNT,
    params: { member: 'rani' },
  }),
];

const DRAFT = { label: 'Draft', tone: 'neutral', icon: 'dashed', dashed: true } as const;
const SUBMITTED = { label: 'Submitted', tone: 'info', icon: 'send' } as const;
const SENT_BACK = { label: 'Sent back', tone: 'warning', icon: 'refresh' } as const;
const SANCTIONED = { label: 'Sanctioned', tone: 'success', icon: 'stamp' } as const;
const REVISED_KFS = { label: 'Revised KFS', tone: 'warning', icon: 'file' } as const;

const application = (
  key: string,
  p: Person,
  filter: ApplicationRow['filter'],
  chip: ApplicationRow['chip'],
  step: number,
  next: string,
  route: string,
  params: object = { person: key },
): ApplicationRow => ({
  key,
  name: p.name,
  appId: p.appId!,
  group: p.group ?? 'No group yet',
  amount: p.amount!,
  filter,
  chip,
  step,
  next,
  search: `${p.name} ${p.appId}`.toLowerCase(),
  route,
  params,
});

const R = MFI_ROUTES;

/** 13 applications = Draft 3 + Submitted 6 + Sent back 1 + Sanctioned 3 (mockup 121). */
export const APPLICATIONS: ApplicationRow[] = [
  application('sunita', PEOPLE.sunita, 'sanctioned', SANCTIONED, 9, 'With operations', R.PRE_DISBURSEMENT, { person: 'sunita', repaymentMode: 'cash' }),
  application('kamla', PEOPLE.kamla, 'sentBack', SENT_BACK, 7, 'Fix loan use', R.APPLICATION_STATUS, { person: 'kamla', scenario: 'sentBack' }),
  application('rekha', PEOPLE.rekha, 'sanctioned', SANCTIONED, 8, 'Autopay pending', R.PRE_DISBURSEMENT, { person: 'rekha', repaymentMode: 'autopay' }),
  application('lalti', PEOPLE.lalti, 'sanctioned', REVISED_KFS, 8, 'Re-accept KFS', R.REVISED_KFS),
  application('pushpa', PEOPLE.pushpa, 'submitted', SUBMITTED, 7, 'With credit team', R.APPLICATION_STATUS),
  application('geeta', PEOPLE.geeta, 'submitted', SUBMITTED, 7, 'With credit team', R.APPLICATION_STATUS),
  application('meena', PEOPLE.meena, 'submitted', SUBMITTED, 7, 'With credit team', R.APPLICATION_STATUS),
  application('usha', { ...PEOPLE.usha, amount: 25000 }, 'submitted', SUBMITTED, 7, 'With credit team', R.APPLICATION_STATUS),
  application('radha', EXTRA_PEOPLE.radha, 'submitted', SUBMITTED, 7, 'With credit team', R.APPLICATION_STATUS),
  application('munni', EXTRA_PEOPLE.munni, 'submitted', SUBMITTED, 7, 'With credit team', R.APPLICATION_STATUS),
  application('savitri', PEOPLE.savitri, 'draft', DRAFT, 2, 'Finish application', R.APPLICATION_HUB),
  application('anita', PEOPLE.anita, 'draft', DRAFT, 2, 'Add co-applicant', R.APPLICATION_HUB),
  application('phool', EXTRA_PEOPLE.phool, 'draft', DRAFT, 2, 'Finish application', R.APPLICATION_HUB),
];
