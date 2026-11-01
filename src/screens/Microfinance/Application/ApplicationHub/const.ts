import { IconName } from '../../../../components';
import { MFI_ROUTES } from '../../../../utils/const';
import { DEMO_LOAN, PEOPLE } from '../../mock';

/** apply = stage 2 current · later = stage 5 current (3-4 done or with the BM) · ready = stages 1-5 done, confirm the loan. */
export type HubProgress = 'apply' | 'later' | 'ready';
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
  /** Bracketed rows: the group comes first, then its center (income can be done any time). */
  anyOrder?: boolean;
}

export const PHASES: Phase[] = [
  { key: 'A', title: 'Set up the loan', meta: 'Steps 1–2', steps: [1, 2] },
  { key: 'B', title: 'Prepare group and center', meta: 'Steps 3–5', steps: [3, 4, 5], anyOrder: true },
  { key: 'C', title: 'Customer confirms', meta: 'Step 6', steps: [6] },
];

/** Phase D: stages 7-10 belong to other teams. Collapsed to one row, expands to these. */
export const AFTER_SEND: { step: number; owner: string; line: string }[] = [
  { step: 7, owner: 'Credit team', line: 'reviews and sanctions the loan' },
  { step: 8, owner: 'Operations', line: 'prepares the agreement, autopay and bank check' },
  { step: 9, owner: 'Finance', line: 'sends the money to the bank account' },
  { step: 10, owner: 'Field officer + customer', line: 'collect instalments at the center meeting' },
];

const GROUP_DONE_ROW: HubRow = {
  step: 4,
  title: 'Form your group',
  subtitle: 'Laxmi JLG-2 · GRT passed',
  state: 'done',
  route: 'GROUP',
  params: { group: 'laxmi', grt: 'passed' },
};

const loanLine = `₹30,000 · ${DEMO_LOAN.tenureMonths} mo · ${DEMO_LOAN.frequency}`;
const ONBOARDED: HubRow = {
  step: 1,
  title: 'Verify the customer',
  subtitle: `${PEOPLE.sunita.id} · KYC verified`,
  state: 'done',
  route: 'CUSTOMER_ONBOARDING',
};
const APPLIED: HubRow = {
  step: 2,
  title: 'Fill the loan application',
  subtitle: `${loanLine} · nominee Ramesh`,
  state: 'done',
  route: 'LOAN_APPLICATION',
};
const CENTER_DONE: HubRow = { step: 3, title: 'Join a village center', subtitle: 'Rampur Center 04 · RMP-C04', state: 'done', route: 'CENTER_DETAIL' };
/** The center is the last step of the group: only a group the Branch Manager approved can join one. */
const CENTER_AFTER_APPROVAL = 'your group joins a center after the Branch Manager approves it';
const CENTER_LOCKED: HubRow = {
  step: 3,
  title: 'Join a village center',
  subtitle: 'Your group joins a center after the Branch Manager approves it',
  state: 'locked',
  reason: CENTER_AFTER_APPROVAL,
  route: 'CENTER_DETAIL',
};

export interface HubVariant {
  /** The stage the application is at (header "Step n of 10" and the 10-tick strip). */
  step: number;
  summary: string;
  rows: HubRow[];
}

/** 134 (stage 2, Your action = fill the application) and 143 (stage 5, stages 3-4 done or with the BM). */
export const HUB: Record<HubProgress, HubVariant> = {
  apply: {
    step: 2,
    summary: `Microfinance (JLG) · ${PEOPLE.sunita.id}`,
    rows: [
      { ...ONBOARDED, subtitle: `Field officer · ${PEOPLE.sunita.id} · KYC verified` },
      { step: 2, title: 'Fill the loan application', subtitle: 'Scheme, amount, co-applicant and nominee', state: 'current', chip: 'action', route: 'LOAN_APPLICATION' },
      CENTER_LOCKED,
      {
        step: 4,
        title: 'Form your group',
        subtitle: 'Add 4–10 members, verify them, sign the pledge, finish training and the Group Recognition Test (GRT)',
        state: 'todo',
        route: 'CREATE_GROUP',
        params: { from: 'hub' },
      },
      { step: 5, title: 'Check household income', subtitle: 'Record business and household income · any time after step 2', state: 'todo', route: 'INCOME_ASSESSMENT' },
      { step: 6, title: 'Customer confirms the loan', subtitle: 'Needs steps 1–5 first', state: 'locked', route: 'KFS' },
    ],
  },
  later: {
    step: 5,
    summary: `${DEMO_LOAN.product} · ${loanLine}`,
    rows: [
      ONBOARDED,
      APPLIED,
      CENTER_LOCKED,
      { step: 4, title: 'Form your group', subtitle: 'Laxmi JLG-2 · Group Recognition Test (GRT) 03 Nov', state: 'todo', chip: 'bm', route: 'GROUP', params: { group: 'laxmi' } },
      { step: 5, title: 'Check household income', subtitle: 'Business, household and bureau', state: 'current', chip: 'action', route: 'INCOME_ASSESSMENT' },
      { step: 6, title: 'Customer confirms the loan', subtitle: 'Needs steps 1–5 first', state: 'locked', route: 'KFS' },
    ],
  },
  ready: {
    step: 6,
    summary: `${DEMO_LOAN.product} · ${loanLine}`,
    rows: [
      ONBOARDED,
      APPLIED,
      CENTER_DONE,
      GROUP_DONE_ROW,
      { step: 5, title: 'Check household income', subtitle: 'Business, household and bureau · saved', state: 'done', route: 'INCOME_ASSESSMENT' },
      {
        step: 6,
        title: 'Customer confirms the loan',
        subtitle: 'Customer reads the Key Fact Statement (KFS), takes the OTP and signs',
        state: 'current',
        chip: 'action',
        route: 'KFS',
      },
    ],
  },
};

/** The group once its GRT has passed (the hub shows this in "later" after the Branch Manager's GRT, and in "ready"). */
export const GROUP_PASSED = { row: GROUP_DONE_ROW, center: CENTER_DONE };

/** The NextStepCard and the single primary button, per progress. The button names the same step as the card. */
export const NEXT: Record<HubProgress, { title: string; description: string; label: string; icon: IconName; next: string }> = {
  apply: {
    title: 'Fill the loan application',
    description: 'Choose the scheme and amount, then add a co-applicant and a nominee. This is step 2.',
    label: 'Fill loan application',
    icon: 'file',
    next: 'Step 2 of 10 · scheme, amount & co-applicant',
  },
  later: {
    title: 'Check household income',
    description: 'Income can start now. The group is with the Branch Manager for its Group Recognition Test (GRT).',
    label: 'Assess income',
    icon: 'trending',
    next: 'Step 5 of 10 · Income assessment',
  },
  ready: {
    title: 'Confirm the loan with the customer',
    description: 'Steps 1–5 are done. Sit with Sunita to read the Key Fact Statement (KFS), take the OTP and signatures.',
    label: 'Confirm loan',
    icon: 'pen',
    next: 'Step 6 of 10 · Loan confirmation (KFS)',
  },
};
