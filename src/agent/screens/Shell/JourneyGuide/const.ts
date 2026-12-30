import { MFI_ROUTES } from '../../../../common/utils/const';
import { ACTORS, STEP, TABS } from '../../const';
import { Target } from '../Home/const';

/** One plain sentence per stage: what happens, and what the officer does. */
export const STAGE_BLURBS: Record<number, string> = {
  [STEP.onboard]: 'Capture the customer, verify Aadhaar and photo, run the credit check.',
  [STEP.income]: 'Visit the home and business, note income and expenses, and check what the family can repay.',
  [STEP.apply]: 'Fill in the amount, purpose and tenure with the customer and save the application.',
  [STEP.center]: 'The last step of the group: once the Branch Manager approves it, assign it to a village center.',
  [STEP.group]: 'Form a group, verify every member and pass the group test (GRT).',
  [STEP.confirm]: 'Show the loan terms (Key Fact Statement) to the customer and take their OTP and signature.',
  [STEP.approval]: 'The credit team reviews the file and approves, sends back or declines it. You follow the status.',
  [STEP.predisb]: 'Operations sets up the repayment and e-sign, and you finish the papers the checklist lists.',
  [STEP.disburse]: 'Finance pays the loan into the customer’s bank account. You confirm the money reached them.',
  [STEP.repay]: 'Collect each installment at the center meeting, give a receipt and deposit the cash.',
};

/** Who is who in the legend (Field + customer is only used by the last stage, so it is not listed). */
export const LEGEND = [ACTORS.fieldOfficer, ACTORS.customer, ACTORS.group, ACTORS.creditTeam, ACTORS.operations, ACTORS.finance];

/** "Set up a group": the steps, one plain sentence each, and where a tap goes. The center is last: only an approved group joins one. */
export const GROUP_SETUP: { title: string; line: string; to: Target; /** The step is left out when this mode of `limits.group` is 0 (hidden on the panel). */ mode?: 'pledgeMode' | 'cgtMode' }[] = [
  { title: 'Name the group', line: 'Pick a name that no other group uses yet.', to: { route: MFI_ROUTES.CREATE_GROUP } },
  { title: 'Add members', line: 'People who live near the center, one per household, and repay on the same schedule.', to: { route: MFI_ROUTES.CREATE_GROUP } },
  { title: 'Verify every member', line: 'Aadhaar, live photo, house photo, ID proof and a credit check for each person.', to: { route: MFI_ROUTES.GROUP } },
  { title: 'Members sign the pledge', line: 'Every member signs or gives a thumbprint to promise to repay together.', to: { route: MFI_ROUTES.GROUP_PLEDGE }, mode: 'pledgeMode' },
  { title: 'Three training sessions', line: 'CGT 1 to 3: short sessions on three different days.', to: { route: MFI_ROUTES.CGT_SESSION }, mode: 'cgtMode' },
  { title: 'Send to the Branch Manager', line: 'The Branch Manager runs the group test (GRT) and approves the group.', to: { route: MFI_ROUTES.GRT_REQUEST } },
  { title: 'Join a center', line: 'Only an approved group is assigned to a center. It then becomes active there.', to: { tab: TABS.CENTERS } },
];
