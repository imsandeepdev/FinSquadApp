import { IconName } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { DEMO_LOAN, PEOPLE } from '../../mock';
import { STEP } from '../../const';

/**
 * income = step 2 current (right after onboarding) · apply = step 3 current (income saved) · later = step 5 current
 * (the group; its center joins after the Branch Manager approves it) · ready = steps 1-5 done, confirm the loan.
 */
export type HubProgress = 'income' | 'apply' | 'later' | 'ready';
export type StepState = 'done' | 'current' | 'todo' | 'locked';

export interface HubRow {
  step: number;
  /** Plain task name: "Join a village center". */
  title: string;
  /** The result when done ("Rampur Center 04 · RMP-C04"), otherwise what the officer will do. */
  subtitle: string;
  state: StepState;
  /** Status chip: "Your turn" / "Waiting · BM"; done and locked rows get theirs from `state`. */
  chip?: 'action' | 'bm';
  /** Why a locked row is locked, when that is not simply "finish an earlier stage". */
  reason?: string;
  /** Where the row opens when it is not locked. */
  route: keyof typeof MFI_ROUTES;
  params?: object;
}

export interface Phase {
  key: 'A' | 'B' | 'C';
  title: string;
  meta: string;
  steps: number[];
  /** Bracketed rows: the group comes first, then its center. */
  anyOrder?: boolean;
}

export const PHASES: Phase[] = [
  { key: 'A', title: 'Set up the loan', meta: 'Steps 1–3', steps: [STEP.onboard, STEP.income, STEP.apply] },
  { key: 'B', title: 'Prepare group and center', meta: 'Steps 4–5', steps: [STEP.center, STEP.group], anyOrder: true },
  { key: 'C', title: 'Customer confirms', meta: 'Step 6', steps: [STEP.confirm] },
];

/** Phase D: stages 7-10 belong to other teams. Collapsed to one row, expands to these. */
export const AFTER_SEND: { step: number; owner: string; line: string }[] = [
  { step: 7, owner: 'Credit team', line: 'reviews and sanctions the loan' },
  { step: 8, owner: 'Operations', line: 'prepares the agreement, autopay and bank check' },
  { step: 9, owner: 'Finance', line: 'sends the money to the bank account' },
  { step: 10, owner: 'Field officer + customer', line: 'collect instalments at the center meeting' },
];

const GROUP_DONE_ROW: HubRow = {
  step: STEP.group,
  title: 'Form your group',
  subtitle: 'Laxmi JLG-2 · GRT passed',
  state: 'done',
  route: 'GROUP',
  params: { group: 'laxmi', grt: 'passed' },
};

const loanLine = `₹30,000 · ${DEMO_LOAN.tenureMonths} mo · ${DEMO_LOAN.frequency}`;
const ONBOARDED: HubRow = {
  step: STEP.onboard,
  title: 'Verify the customer',
  subtitle: `${PEOPLE.sunita.id} · KYC verified`,
  state: 'done',
  route: 'CUSTOMER_ONBOARDING',
};
const INCOME_DONE: HubRow = { step: STEP.income, title: 'Check household income', subtitle: 'Business, household and bureau · saved', state: 'done', route: 'INCOME_ASSESSMENT' };
const APPLIED: HubRow = {
  step: STEP.apply,
  title: 'Fill the loan application',
  subtitle: `${loanLine} · nominee Ramesh`,
  state: 'done',
  route: 'LOAN_APPLICATION',
};
const CENTER_DONE: HubRow = { step: STEP.center, title: 'Join a village center', subtitle: 'Rampur Center 04 · RMP-C04', state: 'done', route: 'CENTER_DETAIL' };
/** The center is the last step of the group: only a group the Branch Manager approved can join one. */
const CENTER_AFTER_APPROVAL = 'your group joins a center after the Branch Manager approves it';
const CENTER_LOCKED: HubRow = {
  step: STEP.center,
  title: 'Join a village center',
  subtitle: 'Your group joins a center after the Branch Manager approves it',
  state: 'locked',
  reason: CENTER_AFTER_APPROVAL,
  route: 'CENTER_DETAIL',
};
const GROUP_TODO: HubRow = {
  step: STEP.group,
  title: 'Form your group',
  subtitle: 'Add 4–10 members, verify them, sign the pledge, finish training and the Group Recognition Test (GRT)',
  state: 'todo',
  route: 'CREATE_GROUP',
  params: { from: 'hub' },
};
const CONFIRM_LOCKED: HubRow = { step: STEP.confirm, title: 'Customer confirms the loan', subtitle: 'Needs steps 1–5 first', state: 'locked', route: 'KFS' };

export interface HubVariant {
  /** The stage the application is at (header "Step n of 10" and the 10-tick strip). */
  step: number;
  summary: string;
  rows: HubRow[];
}

export const HUB: Record<HubProgress, HubVariant> = {
  income: {
    step: STEP.income,
    summary: `Microfinance (JLG) · ${PEOPLE.sunita.id}`,
    rows: [
      { ...ONBOARDED, subtitle: `Field officer · ${PEOPLE.sunita.id} · KYC verified` },
      { step: STEP.income, title: 'Check household income', subtitle: 'Business, household and bureau · sets the loan she can repay', state: 'current', chip: 'action', route: 'INCOME_ASSESSMENT' },
      { step: STEP.apply, title: 'Fill the loan application', subtitle: 'Needs the household income first', state: 'locked', route: 'LOAN_APPLICATION' },
      CENTER_LOCKED,
      GROUP_TODO,
      CONFIRM_LOCKED,
    ],
  },
  apply: {
    step: STEP.apply,
    summary: `Microfinance (JLG) · ${PEOPLE.sunita.id}`,
    rows: [
      ONBOARDED,
      INCOME_DONE,
      { step: STEP.apply, title: 'Fill the loan application', subtitle: 'Scheme, amount, co-applicant and nominee', state: 'current', chip: 'action', route: 'LOAN_APPLICATION' },
      CENTER_LOCKED,
      GROUP_TODO,
      CONFIRM_LOCKED,
    ],
  },
  later: {
    step: STEP.group,
    summary: `${DEMO_LOAN.product} · ${loanLine}`,
    rows: [
      ONBOARDED,
      INCOME_DONE,
      APPLIED,
      CENTER_LOCKED,
      { step: STEP.group, title: 'Form your group', subtitle: 'Laxmi JLG-2 · pledge, training and the Group Recognition Test (GRT)', state: 'current', chip: 'action', route: 'GROUP', params: { group: 'laxmi' } },
      CONFIRM_LOCKED,
    ],
  },
  ready: {
    step: STEP.confirm,
    summary: `${DEMO_LOAN.product} · ${loanLine}`,
    rows: [
      ONBOARDED,
      INCOME_DONE,
      APPLIED,
      CENTER_DONE,
      GROUP_DONE_ROW,
      {
        step: STEP.confirm,
        title: 'Customer confirms the loan',
        subtitle: 'Customer reads the Key Fact Statement (KFS), takes the OTP and signs',
        state: 'current',
        chip: 'action',
        route: 'KFS',
      },
    ],
  },
};

/** The NextStepCard and the single primary button, per progress. The button names the same step as the card. */
export const NEXT: Record<HubProgress, { title: string; description: string; label: string; icon: IconName; next: string }> = {
  income: {
    title: 'Check household income',
    description: 'Record the business and household income and expenses first: they set the loan she can repay. This is step 2.',
    label: 'Assess income',
    icon: 'trending',
    next: `Step ${STEP.income} of 10 · Income assessment`,
  },
  apply: {
    title: 'Fill the loan application',
    description: 'Choose the scheme and amount, then add a co-applicant and a nominee. This is step 3.',
    label: 'Fill loan application',
    icon: 'file',
    next: `Step ${STEP.apply} of 10 · scheme, amount & co-applicant`,
  },
  later: {
    title: 'Form the group',
    description: 'Add the members, take the pledge and the training, then the Branch Manager runs the Group Recognition Test (GRT). The center follows once the group is approved.',
    label: 'Open group',
    icon: 'users',
    next: `Step ${STEP.group} of 10 · Group formation`,
  },
  ready: {
    title: 'Confirm the loan with the customer',
    description: 'Steps 1–5 are done. Sit with Sunita to read the Key Fact Statement (KFS), take the OTP and signatures.',
    label: 'Confirm loan',
    icon: 'pen',
    next: `Step ${STEP.confirm} of 10 · Loan confirmation (KFS)`,
  },
};
