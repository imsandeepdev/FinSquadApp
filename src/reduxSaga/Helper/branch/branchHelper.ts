/** Words and screens for the codes of the branch APIs (BRANCH_APP_API.md, part 5). A code the app does not know never breaks a list. */
import { formatINR } from '../../../common/utils/format';
import { AttentionItem, Menu, Task, TaskNote } from '../../TypeRequest/branch';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
/** `screen` is a key of the staff screens (src/staff/routes.ts); null: listed, but nothing opens. */
export interface TaskInfo { label: string; name: string; icon: string; tone: Tone; verb: string; screen: string | null }

const TASKS: Record<string, TaskInfo> = {
  LOAN: { label: 'Loans', name: 'Loan approval', icon: 'stamp', tone: 'warning', verb: 'Review', screen: 'loan' },
  DOCUMENTS: { label: 'Documents', name: 'KYC documents', icon: 'file', tone: 'info', verb: 'Check', screen: 'loan' },
  GRT: { label: 'GRT', name: 'Group test (GRT)', icon: 'users', tone: 'info', verb: 'Schedule', screen: 'grt' },
  PREPARE: { label: 'To prepare', name: 'Payout checklist', icon: 'banknote', tone: 'warning', verb: 'Request', screen: 'payout' },
  PAYOUT: { label: 'Payouts', name: 'Payout approval', icon: 'banknote', tone: 'success', verb: 'Review', screen: 'payout' },
  PAYOUT_FAILED: { label: 'Failed', name: 'Failed payout', icon: 'alert', tone: 'danger', verb: 'Resolve', screen: 'payout' },
  PAYOUT_CHECK: { label: 'To settle', name: 'Payout differs from the bank', icon: 'alert', tone: 'danger', verb: 'Settle', screen: 'payout' },
  AUTOPAY_CHECK: { label: 'To settle', name: 'Autopay answer unclear', icon: 'repeat', tone: 'warning', verb: 'Settle', screen: 'autopayToday' },
  CHECK: { label: 'Collections', name: 'Collection check', icon: 'wallet', tone: 'info', verb: 'Check', screen: 'collection' },
  APPROVE: { label: 'Collections', name: 'Collection approval', icon: 'wallet', tone: 'success', verb: 'Approve', screen: 'collection' },
  DEPOSIT: { label: 'Deposits', name: 'Cash deposit', icon: 'wallet', tone: 'warning', verb: 'Verify', screen: 'deposit' },
  AUTOPAY: { label: 'Autopay', name: 'Autopay debits', icon: 'repeat', tone: 'info', verb: 'Send', screen: 'autopayToday' },
  PHONE: { label: 'Phones', name: 'Phone approval', icon: 'smartphone', tone: 'info', verb: 'Approve', screen: 'phones' },
  STAFF_KYC: { label: 'Staff KYC', name: 'Staff KYC', icon: 'idcard', tone: 'info', verb: 'Check', screen: 'staffKyc' },
};
const dayAndTime = (iso: string) => {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${today ? 'today' : `${two(d.getDate())}/${two(d.getMonth() + 1)}`} at ${two(d.getHours())}:${two(d.getMinutes())}`;
};
export const taskInfo = (t: Pick<Task, 'type' | 'note' | 'ready'>): TaskInfo => {
  const info = TASKS[t.type] ?? { label: 'Other', name: t.type, icon: 'info', tone: 'neutral' as const, verb: 'View', screen: null };
  if (t.type === 'GRT' && t.note?.code === 'SCHEDULED') return { ...info, verb: 'Start GRT' };
  // The first person wrote what happened: this one confirms it.
  if (t.type === 'PAYOUT_CHECK' && t.note?.code === 'PROPOSED') return { ...info, verb: 'Confirm' };
  if (t.type === 'PREPARE' && t.ready === false) return { ...info, verb: 'View' };
  if (t.type === 'STAFF_KYC' && t.note?.code === 'UPLOAD') return { ...info, verb: 'Upload' };
  return info;
};
/** What a task opens with: the screen's own id. */
export const taskParams = (t: Task) => (t.type === 'GRT' || t.type === 'CHECK' || t.type === 'APPROVE' ? { groupId: t.id } : { id: t.id });
/** The small line under a task: what stands in the way, or when. */
export const noteText = (note: TaskNote | null | undefined): string | null => {
  if (!note) return null;
  switch (note.code) {
    case 'DOCUMENTS': return note.count ? `${note.count} ${note.count === 1 ? 'document' : 'documents'} to check first` : null;
    case 'REQUESTED': return note.day ? `Asked for ${dayAndTime(note.day)}` : null;
    case 'SCHEDULED': return note.day ? `GRT ${dayAndTime(note.day)}` : null;
    case 'BANK': return note.reference ? `Paid into the bank, ${note.reference}` : 'Paid into the bank';
    case 'CASHIER': return 'Handed to the branch cashier';
    case 'UPLOAD': return 'A document is to be uploaded';
    case 'REFUSED': return note.text ? `Sent back: ${note.text}` : 'Sent back by the Branch Manager';
    case 'DIFFERS': return note.text ?? 'The bank says something else: settle it from the statement';
    case 'PROPOSED': return note.text ?? 'Settled by the first person: confirm it';
    case 'HELD': return note.text ?? 'The bank holds the debit: no clear answer';
    case 'SENT': return note.text ?? 'Sent to the bank: no clear answer yet';
    default: return note.text ?? null; // PAPERS, FAILED: the server's own words
  }
};

export interface AttentionInfo { icon: string; tone: Tone; title: string; text: string | null; open: [string, object?] | null }
const many = (n: number, one: string, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
/** Home's "Needs attention": null for a code the app does not know (it is left out). */
export const attentionInfo = (a: AttentionItem): AttentionInfo | null => {
  const n = a.count ?? 0;
  switch (a.code) {
    case 'CASH_OLD': return { icon: 'wallet', tone: 'danger', title: `${formatINR(Math.round(a.amount ?? 0))} cash not deposited`, text: a.name ?? null, open: a.personId ? ['person', { id: a.personId }] : null };
    case 'MEETING_LATE': return { icon: 'clock', tone: 'danger', title: `${a.name ?? 'A'} meeting not started`, text: a.text ?? null, open: a.centerId ? ['members', { centerId: a.centerId }] : ['collections'] };
    case 'MEETINGS_LATE': return { icon: 'clock', tone: 'danger', title: `${many(n, 'meeting')} not started`, text: a.text ?? null, open: ['collections'] };
    case 'MISSED': return { icon: 'wallet', tone: 'danger', title: `${many(n, 'customer')} missed today`, text: a.amount ? `${formatINR(Math.round(a.amount))} not received` : null, open: ['members', { missed: true }] };
    case 'KYC': return { icon: 'idcard', tone: a.old ? 'warning' : 'info', title: `${n} KYC pending`, text: a.old ? `${a.old} over 7 days${a.text ? `, mostly ${a.text}` : ''}` : a.text ?? null, open: ['files', { step: 'KYC' }] };
    case 'FILES_OLD': return { icon: 'file', tone: 'warning', title: `${many(n, 'loan file')} not moving`, text: 'No progress for over 7 days', open: ['files', { step: a.step ?? undefined }] };
    case 'SENT_BACK': return { icon: 'refresh', tone: 'warning', title: `${many(n, 'loan')} sent back`, text: a.name ?? null, open: ['files', { step: 'CONFIRMATION' }] };
    case 'PAYOUT_OTHER': return { icon: 'users', tone: 'warning', title: 'Payout needs another approver', text: a.name ?? null, open: a.applicationId ? ['payout', { id: a.applicationId }] : ['branchPayouts'] };
    case 'PROMISES': return { icon: 'alert', tone: 'warning', title: `${many(n, 'promise')} not kept`, text: 'Customers who said they would pay', open: ['overdue'] };
    default: return null;
  }
};

export const STEP_LABEL: Record<string, string> = { KYC: 'KYC', INCOME: 'Income', LOAN_FORM: 'Loan form', GROUP: 'Group', CONFIRMATION: 'Confirmation', GRT: 'GRT', CREDIT: 'Loan approval', PAPERS: 'Loan papers', PAYOUT: 'Payout' };
export const stepLabel = (step: string) => STEP_LABEL[step] ?? step;
export const STAGE: Record<string, { label: string; tone: Tone }> = {
  NEW: { label: 'New', tone: 'info' }, TALKED: { label: 'Talked', tone: 'warning' }, INTERESTED: { label: 'Interested', tone: 'success' },
  GIVEN: { label: 'With agent', tone: 'info' }, CUSTOMER: { label: 'Customer', tone: 'success' }, CLOSED: { label: 'Closed', tone: 'neutral' },
};
export const stageInfo = (stage: string) => STAGE[stage] ?? { label: stage, tone: 'neutral' as const };
/** A lead that is still to be called. */
export const leadIsOpen = (stage: string) => ['NEW', 'TALKED', 'INTERESTED'].includes(stage);

/** module:action of the menu (94); `*` on either side stands for all. */
export const may = (menu: Pick<Menu, 'permissions'> | null | undefined, right: string) => {
  const [module, action] = right.split(':');
  return !!menu?.permissions.some(p => {
    const [m, a] = p.split(':');
    return (m === '*' || m === module) && (a === '*' || a === action);
  });
};
/** The menu's lines by key, with the name for the bottom bar. */
export const menuItems = (menu: Menu | null | undefined) => (menu?.groups ?? []).flatMap(g => g.items);
export const tabLabel = (menu: Menu | null | undefined, key: string) => {
  const item = menuItems(menu).find(i => i.key === key);
  return item?.short || item?.label.split(' ')[0] || key;
};
