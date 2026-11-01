import { BRANCH_MANAGER, DEMO_LOAN, OFFICER } from '../../mock';

export type Decision = 'approve' | 'sendBack' | 'reject';

export const DECISIONS = [
  { label: 'Approve', value: 'approve' },
  { label: 'Send back', value: 'sendBack' },
  { label: 'Reject', value: 'reject' },
];

export const RISK_GRADES = ['A1 — Very low', 'A2 — Low', 'B1 — Moderate', 'B2 — Elevated', 'C — High'];

export const REASONS: Record<Decision, string[]> = {
  approve: ['Meets all policy criteria', 'Approved with conditions', 'Strong repayment history'],
  sendBack: ['Loan use is unclear', 'Documents missing', 'Photo not clear', 'Income not verified'],
  reject: ['Above income limit', 'Obligation above 50 %', 'Write-off or days past due (DPD) in bureau', 'Policy exception not allowed'],
};

export const TRAIL = [
  { title: `Field officer · ${OFFICER.name}`, subtitle: 'Submitted · 03 Nov, 4:10 PM' },
  { title: `Branch Manager · ${BRANCH_MANAGER.name}`, subtitle: 'Group Recognition Test (GRT) passed, recommended · 03 Nov' },
];

export const APPLIED = DEMO_LOAN.amount;
export const CONDITION = '+ condition on pre-disbursement: house photo re-take';
export const INITIAL = { amount: String(APPLIED), grade: RISK_GRADES[1], decision: 'approve' as Decision, reason: REASONS.approve[0], remarks: 'Approve. FO to retake house photo before disbursement.' };
