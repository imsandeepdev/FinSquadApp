import { IconName } from '../../../../common/components';
import { MFI_ROUTES } from '../../../../common/utils/const';
import { formatINR } from '../../../../common/utils/format';
import { nextTarget } from '../../../../reduxSaga/Helper/onboarding/onboardingHelper';
import { CustomerFile, OnboardingStep } from '../../../../reduxSaga/TypeRequest/onboarding';
import { STAGES, STEP } from '../../const';

export type StepState = 'done' | 'current' | 'todo' | 'locked';

export interface HubRow {
  step: number;
  /** Plain task name: "Join a village center". */
  title: string;
  /** The result when done ("Rampur Mahila · JAB-C01"), otherwise what the officer will do. */
  subtitle: string;
  state: StepState;
  /** Status chip: "Your turn" / "Waiting · BM"; done and locked rows get theirs from `state`. */
  chip?: 'action' | 'bm';
  /** Why a locked row is locked, when that is not simply "finish an earlier stage". */
  reason?: string;
  /** Where the row opens when it is not locked. */
  route: string;
  params?: object;
}

export interface Phase {
  key: 'A' | 'B' | 'C';
  title: string;
  meta: string;
  steps: number[];
}

export const PHASES: Phase[] = [
  { key: 'A', title: 'Set up the loan', meta: 'Steps 1–3', steps: [STEP.onboard, STEP.income, STEP.apply] },
  { key: 'B', title: 'Prepare center and group', meta: 'Steps 4–5', steps: [STEP.center, STEP.group] },
  { key: 'C', title: 'Customer confirms', meta: 'Step 6', steps: [STEP.confirm] },
];

/** Phase D: stages 7-10 belong to other teams. Collapsed to one row, expands to these. */
export const AFTER_SEND: { step: number; owner: string; line: string }[] = [
  { step: 7, owner: 'Credit team', line: 'reviews and sanctions the loan' },
  { step: 8, owner: 'Operations', line: 'prepares the agreement, autopay and bank check' },
  { step: 9, owner: 'Finance', line: 'sends the money to the bank account' },
  { step: 10, owner: 'Field officer + customer', line: 'collect installments at the center meeting' },
];

/** The file's step keys (server) per app stage; onboarding is done when its last step (credit check) is. */
const STEP_KEY: Record<string, string> = {
  [STEP.income]: 'income',
  [STEP.apply]: 'application',
  [STEP.center]: 'center',
  [STEP.group]: 'group',
  [STEP.confirm]: 'confirmation',
};

const TITLE: Record<number, string> = {
  [STEP.onboard]: 'Verify the customer',
  [STEP.income]: 'Household Income',
  [STEP.apply]: 'Fill the loan application',
  [STEP.center]: 'Join a village center',
  [STEP.group]: 'Form your group',
  [STEP.confirm]: 'Customer confirms the loan',
};

const TODO: Record<number, string> = {
  [STEP.income]: 'Business, household and bureau · sets the loan she can repay',
  [STEP.apply]: 'Scheme, amount, co-applicant and nominee',
  [STEP.center]: 'Choose or create the village center where the group meets',
  [STEP.group]: 'Add 4–10 members, sign the pledge, finish training and the Group Recognition Test (GRT)',
  [STEP.confirm]: 'Customer reads the Key Fact Statement (KFS), takes the OTP and signs',
};

/** "Done" line of a stage from the file's summaries. */
const doneLine = (step: number, file: CustomerFile): string => {
  if (step === STEP.onboard) return `${file.customer.customerNo} · KYC verified`;
  if (step === STEP.income) {
    const amount = file.income?.result.eligibleLoanAmount;
    return amount ? `Eligible up to ${formatINR(amount)} · saved` : 'Business, household and bureau · saved';
  }
  if (step === STEP.apply) {
    const a = file.loanApplication;
    return a?.amount ? `${formatINR(a.amount)} · ${a.tenureMonths ?? '–'} mo · ${a.frequency?.toLowerCase() ?? ''}` : 'Saved';
  }
  if (step === STEP.center) return file.center?.name ?? 'Center chosen';
  if (step === STEP.group) return [file.group?.name, file.group?.status].filter(Boolean).join(' · ') || 'GRT passed';
  return 'Confirmed · sent to credit';
};

const routeOf = (step: number, file: CustomerFile): { route: string; params?: object } => {
  const groupId = file.group?.id;
  const centerId = file.center?.id;
  if (step === STEP.onboard) return { route: MFI_ROUTES.CUSTOMER_ONBOARDING };
  if (step === STEP.income) return { route: MFI_ROUTES.INCOME_ASSESSMENT };
  if (step === STEP.apply) return { route: MFI_ROUTES.LOAN_APPLICATION };
  if (step === STEP.center) return centerId ? { route: MFI_ROUTES.CENTER_DETAIL, params: { centerId } } : { route: MFI_ROUTES.CENTERS, params: { pick: true } };
  if (step === STEP.group) {
    if (groupId) return { route: MFI_ROUTES.GROUP, params: { groupId } };
    return centerId ? { route: MFI_ROUTES.CENTER_DETAIL, params: { centerId } } : { route: MFI_ROUTES.CENTERS, params: { pick: true } };
  }
  return { route: MFI_ROUTES.KFS };
};

const stateOf = (s: OnboardingStep | undefined): StepState =>
  !s ? 'locked' : s.status === 'done' ? 'done' : s.status === 'current' ? 'current' : 'locked';

export interface Hub {
  /** The stage the application is at (header "Step n of 10" and the strip). */
  step: number;
  rows: HubRow[];
  next: { title: string; description: string; label: string; icon: IconName; route: string; params?: object } | null;
}

/** The hub from the customer file: rows from file.steps, the primary from file.nextAction. */
export const hubOf = (file: CustomerFile): Hub => {
  const byKey = Object.fromEntries(file.steps.map(s => [s.key, s]));
  const onboarded = byKey.credit_check?.status === 'done';
  const rows: HubRow[] = [STEP.onboard, STEP.income, STEP.apply, STEP.center, STEP.group, STEP.confirm].map(step => {
    const s = step === STEP.onboard ? undefined : byKey[STEP_KEY[step]];
    const state: StepState = step === STEP.onboard ? (onboarded ? 'done' : 'current') : stateOf(s);
    const groupStatus = file.group?.status;
    const waitingBm = step === STEP.group && (groupStatus === 'GRT requested' || groupStatus === 'GRT scheduled');
    return {
      step,
      title: TITLE[step],
      subtitle: state === 'done' ? doneLine(step, file) : waitingBm ? `${file.group?.name} · GRT with the Branch Manager` : s?.note ?? TODO[step] ?? '',
      state,
      chip: state === 'current' ? (waitingBm ? 'bm' : 'action') : undefined,
      ...routeOf(step, file),
    };
  });
  const current = rows.find(r => r.state === 'current');
  const na = file.nextAction;
  const step = current?.step ?? (rows.every(r => r.state === 'done') ? STEP.confirm + 1 : STEP.onboard);
  const icon: Record<number, IconName> = {
    [STEP.income]: 'trending', [STEP.apply]: 'file', [STEP.center]: 'mapPin', [STEP.group]: 'users', [STEP.confirm]: 'pen',
  };
  const target = nextTarget(file);
  // Sent back: credit's reason first; the button opens the status screen with the fix options (nextTarget).
  const sentBack = file.decision?.outcome === 'SENT_BACK';
  return {
    step,
    rows,
    next: na
      ? {
          title: sentBack ? 'Sent back by credit' : na.text,
          description: (sentBack ? file.decision?.reason : na.hint) ?? STAGES[step - 1]?.blurb ?? '',
          label: sentBack ? 'See what to fix' : na.text,
          icon: icon[step] ?? 'arrowRight',
          route: target.route,
          params: target.params,
        }
      : null,
  };
};
