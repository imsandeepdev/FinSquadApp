import { MFI_ROUTES } from '../../../../utils/const';
import { ACTORS, STAGES, STEP, TABS } from '../../const';
import { STAGE_COUNTS, Target } from '../Home/const';

/** One plain sentence per stage: what happens, and what the officer does. */
export const STAGE_BLURBS: Record<number, string> = {
  [STEP.onboard]: 'Capture the customer, verify Aadhaar and photo, run the credit check.',
  [STEP.income]: 'Visit the home and business, note income and expenses, and check what the family can repay.',
  [STEP.apply]: 'Fill in the amount, purpose and tenure with the customer and save the application.',
  [STEP.center]: 'The last step of the group: once the Branch Manager approves it, assign it to a village center.',
  [STEP.group]: 'Form a group of 4–10, verify every member, take the pledge, finish training and pass the group test (GRT).',
  [STEP.confirm]: 'Show the loan terms (Key Fact Statement) to the customer and take their OTP and signature.',
  [STEP.approval]: 'The credit team reviews the file and approves, sends back or declines it. You follow the status.',
  [STEP.predisb]: 'Operations sets up auto-debit and e-sign, and the group signs the center declaration.',
  [STEP.disburse]: 'Finance pays the loan into the customer’s bank account. You confirm the money reached them.',
  [STEP.repay]: 'Collect each instalment at the center meeting, give a receipt and deposit the cash.',
};

/** Who is who in the legend (Field + customer is only used by the last stage, so it is not listed). */
export const LEGEND = [ACTORS.fieldOfficer, ACTORS.customer, ACTORS.group, ACTORS.creditTeam, ACTORS.operations, ACTORS.finance];

/** Open items per stage: the same numbers as the badges on the Home lifecycle grid. */
export const FUNNEL = STAGES.map(s => ({ step: s.step, count: STAGE_COUNTS[s.step] ?? 0 }));
export const OPEN_TOTAL = FUNNEL.reduce((n, f) => n + f.count, 0);
export const OPEN_STAGES = FUNNEL.filter(f => f.count > 0).length;
export const BUSIEST = FUNNEL.reduce((a, b) => (b.count > a.count ? b : a));

/** "Set up a group": the 8 steps, one plain sentence each, and where a tap goes. The center is last: only an approved group joins one. */
export const GROUP_SETUP: { title: string; line: string; to: Target }[] = [
  { title: 'Name the group', line: 'Pick a name that no other group uses yet.', to: { route: MFI_ROUTES.CREATE_GROUP } },
  { title: 'Add members (4 to 10)', line: 'People who live within 1 km, one per household, and repay on the same schedule.', to: { route: MFI_ROUTES.CREATE_GROUP } },
  { title: 'Verify every member', line: 'Aadhaar, live photo, house photo, ID proof and a credit check for each person.', to: { route: MFI_ROUTES.GROUP } },
  { title: 'Choose Leader and Secretary', line: 'One person for each role. Everyone else is a plain Member.', to: { route: MFI_ROUTES.CREATE_GROUP } },
  { title: 'Members sign the pledge', line: 'Every member signs or gives a thumbprint to promise to repay together.', to: { route: MFI_ROUTES.GROUP_PLEDGE } },
  { title: 'Three training sessions', line: 'CGT 1 to 3: short sessions on three different days.', to: { route: MFI_ROUTES.CGT_SESSION } },
  { title: 'Send to the Branch Manager', line: 'The Branch Manager runs the group test (GRT) and approves the group.', to: { route: MFI_ROUTES.GRT_REQUEST } },
  { title: 'Join a center', line: 'Only an approved group is assigned to a center. It then becomes active there.', to: { tab: TABS.CENTERS } },
];
