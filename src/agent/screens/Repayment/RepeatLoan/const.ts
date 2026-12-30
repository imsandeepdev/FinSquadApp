import { STEP } from '../../const';
import { formatINR } from '../../../../common/utils/format';

export const CUSTOMER = { name: 'Rani Devi', group: 'Saraswati JLG-4', center: 'BTP-C01' };

export const OFFER = { limit: 75000, cycle: 2, product: 'Income Generation' };

export const PREVIOUS_CYCLE = [
  { label: 'Cycle 1', value: `${formatINR(25000)} · LS2501144` },
  { label: 'Closed on', value: '24 Nov 2026 · 24 of 24' },
  { label: 'Max days past due', value: '0 days' },
  { label: 'Attendance', value: '96%' },
];

export const CHECKS = ['Fully repaid', 'Max days past due ≤ 30', 'Attendance ≥ 75%', 'KYC valid', 'Group active'];

/** Stages a repeat loan does not repeat; it starts at the income assessment. */
export const START_STAGE = STEP.income;
export const SKIPPED = [
  { stage: STEP.onboard, label: 'Onboarding · skipped' },
  { stage: STEP.center, label: 'Center · skipped' },
  { stage: STEP.group, label: 'Group · skipped' },
];

export const FRESH_NOTE = 'Fresh: consent OTP (older than 90 days), credit check, income assessment and Key Fact Statement (KFS).';
