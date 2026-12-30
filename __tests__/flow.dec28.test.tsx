/**
 * The 28 December 2026 final document: notes are counted only when the panel says so (`noteCount` of 60, 64, 70), forms and fields
 * follow the panel (`fields`, with the form switches), the scheme is asked on the first step only when the lookups bring `schemes`,
 * and the pledge can be switched off. The removed parts (co-applicant checks, quotation, leader and secretary, witness list) are
 * covered where they lived: flow.money, flow.loanStages, flow.createGroup, form.test, reduxHelpers.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { AppDatePicker, AppDropdown, DenominationGrid } from '../src/common/components';
import { noteCountOf } from '../src/reduxSaga/Helper/collect/collectHelper';
import { fieldRules } from '../src/reduxSaga/Helper/common/fieldHelper';
import { toIncomeBody } from '../src/agent/screens/Income/IncomeAssessment/api';

jest.useFakeTimers();

const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const sent = (method: string, path: RegExp) => fake.calls.filter(c => c.method === method && path.test(c.path));
const grids = (app: App) => app.tree.root.findAllByType(DenominationGrid).length;
const count = (app: App, notes: Record<string, string>) => act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange(notes));
const type = (app: App, title: string, value: string) =>
  act(() => app.tree.root.findAll(n => n.props.title === title && typeof n.props.onChangeText === 'function').pop()!.props.onChangeText(value));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const amountOnly = { noteCount: 'HIDDEN', notes: [] };

describe('counting notes follows the panel (noteCount)', () => {
  test('noteCountOf: a missing key is REQUIRED (older server); no notes to count is HIDDEN', () => {
    expect(noteCountOf({ notes: [500, 100] })).toBe('REQUIRED');
    expect(noteCountOf({})).toBe('REQUIRED');
    expect(noteCountOf({ noteCount: 'OPTIONAL', notes: [500] })).toBe('OPTIONAL');
    expect(noteCountOf({ noteCount: 'HIDDEN', notes: [] })).toBe('HIDDEN');
    expect(noteCountOf({ noteCount: 'OPTIONAL', notes: [] })).toBe('HIDDEN');
  });

  test('payment, HIDDEN: only the amount, no note grid, and no denominations are sent', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => Object.assign(money().loan, amountOnly) });
    await app.press('Collect payment');
    expect(grids(app)).toBe(0);
    expect(app.see('Count the notes')).toBe(false);
    await app.press('Save ₹364');
    const body = sent('POST', /\/loans\/8\/payments$/)[0].body;
    expect(body).toEqual(expect.objectContaining({ amount: 364, mode: 'CASH' }));
    expect(body).not.toHaveProperty('denominations');
    await app.unmount();
  });

  test('receipt: "Deposit cash" only on a cash receipt the branch has not approved; not on UPI, not once approved', async () => {
    const receipt = (over: object) => ({
      id: 1, receiptNo: 'RCT-A', amount: 100, mode: 'CASH', reference: null, paidBy: 'SELF', principal: 80, interest: 20, collectedAt: '2026-12-20T10:00:00.000Z',
      collectedBy: null, status: 'Posted', reversedAt: null, reversalReason: null, approval: { status: 'PENDING', checkedBy: null, checkedAt: null, approvedBy: null, approvedAt: null }, ...over,
    });
    const open = async (over: object) => {
      const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => { (money().loan as any).receipts = [receipt(over)]; } });
      await app.press('RCT-A');
      return app;
    };
    const cash = await open({});
    expect(cash.see('Deposit cash')).toBe(true);
    await cash.unmount();
    const upi = await open({ mode: 'UPI', reference: '123456789012' });
    expect(upi.see('Deposit cash')).toBe(false);
    await upi.unmount();
    const approved = await open({ approval: { status: 'APPROVED', checkedBy: 'A', checkedAt: '2026-12-21T10:00:00.000Z', approvedBy: 'B', approvedAt: '2026-12-21T11:00:00.000Z' } });
    expect(approved.see('Deposit cash')).toBe(false);
    await approved.unmount();
  });

  test('payment, OPTIONAL: saving without counting works; counted notes must match the amount', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: 8 }, { setup: () => Object.assign(money().loan, { noteCount: 'OPTIONAL' }) });
    await app.press('Collect payment');
    expect(app.see('Count the notes (optional)')).toBe(true);
    await count(app, { '100': '3' });
    await stuck(app, 'Save ₹364');
    expect(app.see('Count the notes to match the amount')).toBe(true);
    await count(app, {});
    await app.press('Save ₹364');
    expect(sent('POST', /\/loans\/8\/payments$/)[0].body).not.toHaveProperty('denominations');
    await app.unmount();
  });

  test('deposit, HIDDEN: the Amount box is filled with the cash in hand and `amount` is sent; less asks why, more is blocked', async () => {
    const app = await launch(R.CASH, undefined, { setup: () => Object.assign(money().cash, amountOnly) });
    const inHand = money().cash.cashInHand;
    await app.press('Deposit cash');
    expect(grids(app)).toBe(0);
    expect(app.tree.root.findAll(n => n.props.title === 'Amount' && typeof n.props.onChangeText === 'function').pop()!.props.value).toBe(String(inHand));

    await type(app, 'Amount', String(inHand + 1));
    expect(app.see(`More than the ₹${inHand} of your receipts`)).toBe(true);
    await type(app, 'Amount', String(inHand - 10));
    expect(app.see('Why does ₹10 stay with you?')).toBe(true);
    await type(app, 'Amount', String(inHand));

    await act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.title === 'Who took the cash?').pop()!.props.onSelect('6'));
    await app.press(`Deposit ₹${inHand}`);
    const { form } = sent('POST', /deposits$/)[0];
    expect(form).toEqual({ clientRef: expect.any(String), amount: String(inHand), to: 'CASHIER', receivedBy: '6' });
    await app.unmount();
  });

  test('deposit, REQUIRED (the key is missing): the notes are the amount, no `amount` is sent', async () => {
    const app = await launch(R.CASH);
    await app.press('Deposit cash');
    expect(grids(app)).toBe(1);
    expect(app.tree.root.findAll(n => n.props.title === 'Amount' && typeof n.props.onChangeText === 'function')).toHaveLength(0);
    await app.unmount();
  });

  test('close meeting, HIDDEN: "Cash with you", no count, no reason; `{ denominations: {} }` is sent', async () => {
    const app = await launch(R.CLOSE_MEETING, { centerId: 6 }, {
      setup: () => Object.assign(money().meeting, { canClose: true, present: 2, cashToCount: 364, ...amountOnly }),
    });
    expect(app.see('Cash with you')).toBe(true);
    expect(app.see('₹364')).toBe(true);
    expect(grids(app)).toBe(0);
    expect(app.see('Why does the count differ?')).toBe(false);
    await app.press('Close meeting', { exact: true });
    expect(sent('POST', /meetings\/6\/close$/)[0].body).toEqual({ denominations: {} });
    await app.unmount();
  });

  test('close meeting, OPTIONAL: closes without a count; a count that differs asks why', async () => {
    const app = await launch(R.CLOSE_MEETING, { centerId: 6 }, {
      setup: () => Object.assign(money().meeting, { canClose: true, present: 2, cashToCount: 364, noteCount: 'OPTIONAL' }),
    });
    expect(app.see('Cash with you')).toBe(true);
    expect(app.see('Count the cash (optional)')).toBe(true);
    expect(app.see('Why does the count differ?')).toBe(false);
    await count(app, { '100': '3' });
    expect(app.see('Why does the count differ?')).toBe(true);
    await stuck(app, 'Close meeting');
    await app.unmount();
  });
});

describe('forms and fields follow the panel', () => {
  test('KYC: a hidden Voter ID is not drawn and not asked for; an optional one does not block', async () => {
    const hidden = await launch(R.OTHER_KYC, undefined, { setup: () => Object.assign(fake.api().fields, { voterId: 'hidden' }) });
    expect(hidden.see('Voter ID (EPIC)')).toBe(false);
    expect(hidden.text()).not.toMatch(/Still needed: Voter ID,/); // the number itself; its photos are dropped by the server
    await hidden.unmount();

    const optional = await launch(R.OTHER_KYC, undefined, { setup: () => Object.assign(fake.api().fields, { voterId: 'optional' }) });
    expect(optional.see('Voter ID (EPIC)')).toBe(true);
    expect(optional.text()).not.toMatch(/Still needed: Voter ID,/);
    await optional.unmount();
  });

  test('personal details: a hidden `relation` draws no husband / father fields and sends neither', async () => {
    const app = await launch(R.PERSONAL_DETAILS, undefined, { stage: 'personal', setup: () => Object.assign(fake.api().fields, { relation: 'hidden' }) });
    expect(app.see('Husband or father')).toBe(false);
    await app.press('Save & continue');
    const body = sent('PUT', /\/personal$/).concat(sent('POST', /\/personal$/))[0].body;
    expect(body).not.toHaveProperty('relation');
    expect(body).not.toHaveProperty('relativeName');
    await app.unmount();
  });

  test('income: `coIncome` hidden leaves out the Co-applicant step and never sends a co-applicant', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'eligible' }, { setup: () => Object.assign(fake.api().fields, { coIncome: 'hidden' }) });
    expect(app.see('Co-applicant')).toBe(false);
    expect(app.see('Next: Expenses')).toBe(true);
    await app.unmount();

    const form: any = { activities: [], members: [], coApplicant: { id: 0, name: 'Ramesh', relation: 'SPOUSE', work: 'FARMING', income: '5000', frequency: 'MONTHLY' }, otherIncome: {}, household: {}, notInBureau: '' };
    expect(toIncomeBody(form, fieldRules({ coIncome: 'hidden' }))).not.toHaveProperty('coApplicant');
    expect(toIncomeBody(form, fieldRules({}))).toHaveProperty('coApplicant');
  });

  test('new customer: the scheme is asked only when the lookups bring `schemes`, and its own form then applies', async () => {
    const none = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
    expect(none.see('Loan scheme')).toBe(false);
    await none.unmount();

    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null, setup: () => { fake.api().lookupSchemes = [{ id: 7, name: 'Scheme from the panel', fields: { pan: 'hidden' } }]; } });
    expect(app.see('Loan scheme')).toBe(true);
    expect(app.see('PAN')).toBe(true);
    await act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.sheetTitle === 'Loan scheme').pop()!.props.onSelect('7'));
    expect(app.see('PAN')).toBe(false); // this scheme's own form has no PAN
    await app.unmount();
  });

  test('new customer: the chosen scheme goes as productId with 5, and alone with the PATCH of the edit form', async () => {
    const schemes = () => { fake.api().lookupSchemes = [{ id: 7, name: 'Scheme from the panel' }]; };
    const pick = (app: App) => act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.sheetTitle === 'Loan scheme').pop()!.props.onSelect('7'));

    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null, setup: schemes });
    await app.type('As on Aadhaar', 'Sunita Devi');
    await app.type('10 digits', '9812304310');
    await act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.sheetTitle === 'Gender').pop()!.props.onSelect('Female'));
    await act(() => app.tree.root.findAllByType(AppDatePicker).pop()!.props.onChange('12/04/1988'));
    await app.type('6 digits', '226301');
    await app.type('Village', 'Rampur');
    await pick(app);
    await app.press('Save & continue');
    expect(sent('POST', /\/mobile\/customers$/)[0].body).toEqual(expect.objectContaining({ name: 'Sunita Devi', productId: 7 }));
    await app.unmount();

    const edit = await launch(R.NEW_CUSTOMER, { edit: true }, { stage: 'captured', setup: schemes });
    await pick(edit);
    await edit.press('Save changes');
    expect(sent('PATCH', /\/mobile\/customers\/\d+$/)[0].body).toEqual({ productId: 7 });
    await edit.unmount();
  });

  test('customer hub: "More details" only once the profile step is behind; a switched-off form is not offered', async () => {
    const early = await launch(R.CUSTOMER_ONBOARDING, undefined, { stage: 'aadhaar' });
    expect(early.see('More details')).toBe(false); // the required forms come by nextAction, in order
    await early.unmount();

    const app = await launch(R.CUSTOMER_ONBOARDING, undefined, { stage: 'kyc', setup: () => Object.assign(fake.api().fields, { idsForm: 'hidden' }) });
    expect(app.see('More details')).toBe(true);
    expect(app.see('KYC & documents')).toBe(false);
    await app.press('Personal details');
    app.expectRoute(R.PERSONAL_DETAILS);
    await app.unmount();
  });
});

describe('the pledge can be switched off (29 `pledge.mode`)', () => {
  test('HIDDEN: no pledge step on the group; REQUIRED (or the key missing): it is there', async () => {
    const ids: number[] = [];
    const seed = (pledgeMode?: string) => ({
      stage: null,
      setup: () => {
        ids.length = 0;
        for (const name of ['Sunita Devi', 'Kamla Devi', 'Rekha Yadav', 'Pushpa Devi']) ids.push(fake.seedCustomer('applied', { name, mobile: `98123043${10 + ids.length}` }).id);
        fake.seedGroup(fake.seedCenter().id, ids, { noRelativesAttested: true, ...(pledgeMode ? { pledgeMode } : {}) });
      },
    });
    const hidden = await launch(R.GROUP, { groupId: 1 }, seed('HIDDEN'));
    expect(hidden.text()).not.toMatch(/pledge/i);
    await hidden.unmount();

    const required = await launch(R.GROUP, { groupId: 1 }, seed());
    expect(required.text()).toMatch(/pledge/i);
    await required.unmount();
  });
});
