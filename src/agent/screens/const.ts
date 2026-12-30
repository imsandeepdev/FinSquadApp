import { StackActions } from '@react-navigation/native';
import { IconName } from '../../common/components';

/**
 * The 10 microfinance (JLG) loan stages. Every stage screen shows
 * "Step n of 10" and a <StageStrip step={n} actor={...} />.
 * (A 7-step wizard exists in the audit doc but was archived: see SCREENS.md 17.11.)
 */
export const TOTAL_STAGES = 10;

export type Actor = { label: string; icon: IconName };

export const ACTORS = {
  fieldOfficer: { label: 'Field officer', icon: 'user' },
  customer: { label: 'Customer', icon: 'user' },
  group: { label: 'Group', icon: 'users' },
  creditTeam: { label: 'Credit team', icon: 'shield' },
  operations: { label: 'Operations', icon: 'clipboard' },
  finance: { label: 'Finance', icon: 'banknote' },
  fieldAndCustomer: { label: 'Field + customer', icon: 'users' },
} as const satisfies Record<string, Actor>;

export interface StageDef {
  step: number;
  key: string;
  /** Short label for the Home lifecycle grid. */
  label: string;
  /** Long name for lists / hub rows. */
  title: string;
  icon: IconName;
  actor: Actor;
  /** One plain sentence: what happens in this stage. */
  blurb: string;
}

/** The order IS the stage number: income is assessed right after onboarding, before the loan application. */
const STAGE_LIST: Omit<StageDef, 'step'>[] = [
  { key: 'onboard', label: 'Onboard', title: 'Customer onboarding', icon: 'userPlus', actor: ACTORS.fieldOfficer, blurb: 'Capture the customer, verify Aadhaar and photo, run the credit check.' },
  { key: 'income', label: 'Income', title: 'Income assessment', icon: 'trending', actor: ACTORS.fieldOfficer, blurb: 'Record household income and expenses to find the eligible loan.' },
  { key: 'apply', label: 'Apply', title: 'Loan application', icon: 'file', actor: ACTORS.customer, blurb: 'Pick the scheme and amount, add a co-applicant and a nominee.' },
  { key: 'center', label: 'Center', title: 'Center formation', icon: 'mapPin', actor: ACTORS.fieldOfficer, blurb: 'Join a village center (or create one) where meetings happen.' },
  { key: 'group', label: 'Group', title: 'Group formation', icon: 'users', actor: ACTORS.group, blurb: 'Form a group of 4–10, sign the pledge, finish training and the GRT.' },
  { key: 'confirm', label: 'Confirm', title: 'Loan confirmation', icon: 'pen', actor: ACTORS.customer, blurb: 'Read the key facts, take the OTP and signatures.' },
  { key: 'approval', label: 'Approval', title: 'Credit approval', icon: 'shieldCheck', actor: ACTORS.creditTeam, blurb: 'The credit team reviews and sanctions. Fix anything sent back.' },
  { key: 'predisb', label: 'Pre-disb.', title: 'Pre-disbursement', icon: 'clipboard', actor: ACTORS.operations, blurb: 'Sign the agreement, set up autopay, centre declaration, bank check.' },
  { key: 'disburse', label: 'Disburse', title: 'Disbursement', icon: 'banknote', actor: ACTORS.finance, blurb: 'The money goes to the customer\'s bank account.' },
  { key: 'repay', label: 'Repay', title: 'Repayment', icon: 'wallet', actor: ACTORS.fieldAndCustomer, blurb: 'Collect installments at the center meeting and give receipts.' },
];

export const STAGES: StageDef[] = STAGE_LIST.map((st, i) => ({ ...st, step: i + 1 }));

export type StageKey = 'onboard' | 'income' | 'apply' | 'center' | 'group' | 'confirm' | 'approval' | 'predisb' | 'disburse' | 'repay';

/** Stage number by key: `Step ${STEP.income} of 10`, stageProps(STEP.group). Reordering STAGE_LIST renumbers everything. */
export const STEP = Object.fromEntries(STAGES.map(st => [st.key, st.step])) as Record<StageKey, number>;

/** <ScreenLayout stage={stageProps(4)} /> */
export const stageProps = (step: number) => ({
  step,
  total: TOTAL_STAGES,
  actor: STAGES[step - 1].actor,
  // Makes the strip tappable: opens the "where am I in the journey" sheet.
  map: STAGES.map(st => ({ step: st.step, title: st.title, actor: st.actor.label, blurb: st.blurb })),
});

/** Bottom-tab names inside the MainApp navigator. */
export const TABS = { HOME: 'Home', CUSTOMERS: 'Customers', CENTERS: 'Centers', COLLECT: 'Collect', MORE: 'More' } as const;

/**
 * Jump to a tab from anywhere (tab screens or stack screens): goToTab(navigation, TABS.COLLECT).
 * Uses popTo so an already-open MainApp is reused (Back does not return to stale stack screens);
 * if MainApp is not in the stack yet it is pushed.
 */
export const goToTab = (navigation: { dispatch: (action: any) => void }, tab: (typeof TABS)[keyof typeof TABS], params?: object) =>
  navigation.dispatch(StackActions.popTo('MainApp', { screen: tab, params }));
