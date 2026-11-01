/**
 * Clarity checks for stages 5-10 (income, KFS, credit, pre-disbursement, disbursement, repayment):
 * every screen opens with one NextStepCard that says what to do now (or who we wait for), has one primary
 * button per ActionBar, multi-part screens step through their parts, and the card changes as the user works.
 */
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import { ActionBar, AppButton, NextStepCard, PartStepper, StatusChip } from '../src/components';
import { MFI_ROUTES as R } from '../src/utils/const';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));
const textOf = (n: ReactTestInstance | string): string => (typeof n === 'string' ? n : n.children.map(c => textOf(c as any)).join(''));

const cards = (app: App) => app.tree.root.findAllByType(NextStepCard);
/** Text of the NextStepCard of the open screen (label + title + description). */
const cardText = (app: App) => textOf(cards(app).pop()!);
const stepper = (app: App) => app.tree.root.findAllByType(PartStepper).pop()!;
/** Taps a finished part of the PartStepper, like the user would. */
const tapPart = (app: App, i: number) => act(() => stepper(app).props.onPress(i));

type Label = 'Do this now' | 'Waiting' | 'All set';

/** Every screen of the area, with the label its card opens with. */
const SCREENS: [string, string, object | undefined, Label][] = [
  ['Income assessment', R.INCOME_ASSESSMENT, undefined, 'Do this now'],
  ['Income · income over the cap', R.INCOME_ASSESSMENT, { scenario: 'incomeOverCap' }, 'Do this now'],
  ['Income · obligation over the cap', R.INCOME_ASSESSMENT, { scenario: 'obligationOverCap' }, 'Do this now'],
  ['KFS', R.KFS, undefined, 'Do this now'],
  ['Application status', R.APPLICATION_STATUS, undefined, 'Waiting'],
  ['Application status · sent back', R.APPLICATION_STATUS, { scenario: 'sentBack' }, 'Do this now'],
  ['Credit review', R.CREDIT_REVIEW, undefined, 'Do this now'],
  ['Credit decision', R.CREDIT_DECISION, undefined, 'Do this now'],
  ['Pre-disbursement', R.PRE_DISBURSEMENT, undefined, 'Do this now'],
  ['Pre-disbursement · autopay', R.PRE_DISBURSEMENT, { repaymentMode: 'autopay' }, 'Do this now'],
  ['Pre-disbursement · operations', R.PRE_DISBURSEMENT, { role: 'operations' }, 'Do this now'],
  ['Revised KFS', R.REVISED_KFS, undefined, 'Do this now'],
  ['Mandate', R.MANDATE, undefined, 'Waiting'],
  ['eSign', R.ESIGN, undefined, 'Waiting'],
  ['Centre declaration', R.CENTRE_DECLARATION, undefined, 'Do this now'],
  ['Disbursement', R.DISBURSEMENT, undefined, 'Do this now'],
  ['Disbursement · finance', R.DISBURSEMENT, { role: 'finance' }, 'Do this now'],
  ['Collect', R.COLLECT, undefined, 'Do this now'],
  ['Center meeting', R.CENTER_MEETING, undefined, 'Do this now'],
  ['Receipt', R.RECEIPT, undefined, 'All set'],
  ['Close meeting', R.CLOSE_MEETING, undefined, 'Do this now'],
  ['Close meeting · closed', R.CLOSE_MEETING, { closed: true }, 'Do this now'],
  ['Overdue', R.OVERDUE, undefined, 'Do this now'],
  ['Loan account', R.LOAN_ACCOUNT, undefined, 'All set'],
  ['Loan account · partial (geeta)', R.LOAN_ACCOUNT, { member: 'geeta' }, 'Do this now'],
  ['Loan account · closed (rani)', R.LOAN_ACCOUNT, { member: 'rani' }, 'Do this now'],
  ['Repeat loan', R.REPEAT_LOAN, undefined, 'Do this now'],
];

describe.each(SCREENS)('clarity · %s', (_name, route, params, label) => {
  test('opens with one NextStepCard, one primary per ActionBar and no console errors', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const app = await launch(route, params);
    await app.wait(2000); // skeletons

    expect(cards(app)).toHaveLength(1);
    expect(cardText(app).startsWith(label)).toBe(true);

    // The tab root (Collect) and the overdue list (buttons sit on each member's card) have no ActionBar;
    // every other screen has exactly one, with exactly one primary button.
    const bars = app.tree.root.findAllByType(ActionBar);
    expect(bars).toHaveLength(([R.COLLECT, R.OVERDUE] as string[]).includes(route) ? 0 : 1);
    bars.forEach(bar => {
      const primaries = bar.findAllByType(AppButton).filter(b => b.props.variant === 'primary');
      expect(primaries).toHaveLength(1);
    });

    await app.unmount();
    expect(errors.mock.calls.map(c => String(c[0]).slice(0, 200))).toEqual([]);
    errors.mockRestore();
  });
});

describe('parts advance', () => {
  test('income assessment: Business -> Expenses -> Household -> Result, finished parts go back when tapped', async () => {
    const app = await launch(R.INCOME_ASSESSMENT);
    expect(stepper(app).props.parts).toEqual(['Business', 'Expenses', 'Household', 'Result']);
    expect(stepper(app).props.current).toBe(0);
    expect(cardText(app)).toContain('Tell us how she earns');

    await app.press('Next: Expenses');
    expect(stepper(app).props.current).toBe(1);
    expect(cardText(app)).toContain('What does the business spend?');
    await app.press('Next: Household');
    expect(stepper(app).props.current).toBe(2);
    expect(cardText(app)).toContain('What does the household spend and owe?');
    await app.press('See result');
    expect(stepper(app).props.current).toBe(3);
    expect(cardText(app)).toContain('Eligible · save the assessment');

    await tapPart(app, 0); // Business is done: tapping it goes back
    expect(stepper(app).props.current).toBe(0);
    expect(app.see('Next: Expenses')).toBe(true);
    await app.unmount();
  });

  test('income result: the card says what to do for each blocked case', async () => {
    const over = await launch(R.INCOME_ASSESSMENT, { scenario: 'incomeOverCap' });
    expect(cardText(over)).toContain('Cannot be a microfinance loan');
    expect(stepper(over).props.current).toBe(3);
    await over.unmount();

    const lower = await launch(R.INCOME_ASSESSMENT, { scenario: 'obligationOverCap' });
    expect(cardText(lower)).toContain('Lower the amount');
    await lower.unmount();
  });

  test('KFS: Read terms -> Consents -> OTP & sign, the card follows', async () => {
    const app = await launch(R.KFS);
    expect(stepper(app).props.parts).toEqual(['Read terms', 'Consents', 'OTP & sign']);
    expect(stepper(app).props.current).toBe(0);
    expect(cardText(app)).toContain('Read these terms to Sunita in her language');

    await app.press('Next: Consents');
    expect(stepper(app).props.current).toBe(1);
    expect(cardText(app)).toContain('Customer agrees to 4 consents');
    expect(cardText(app)).toContain('3 of 4 agreed');
    await app.press('I accept joint liability');
    expect(cardText(app)).toContain('4 of 4 agreed');
    await app.press('Send OTP');
    expect(stepper(app).props.current).toBe(2);
    expect(cardText(app)).toContain('Customer shares the OTP, both sign');
    expect(cardText(app)).toContain('0 of 3 done');

    await tapPart(app, 1);
    expect(stepper(app).props.current).toBe(1);
    await tapPart(app, 0);
    expect(stepper(app).props.current).toBe(0);
    await app.unmount();
  });

  test('close meeting: Count cash -> Deposit', async () => {
    const app = await launch(R.CLOSE_MEETING);
    expect(stepper(app).props.parts).toEqual(['Count cash', 'Deposit']);
    expect(stepper(app).props.current).toBe(0);
    expect(cardText(app)).toContain('Cash matches · close the meeting');
    await app.press('Close meeting', { exact: true });
    expect(stepper(app).props.current).toBe(1);
    expect(cardText(app)).toContain('Deposit the cash');
    await app.unmount();
  });
});

describe('the card follows the real state', () => {
  test('pre-disbursement (cash): your actions and others are split, signing hands over to operations', async () => {
    const app = await launch(R.PRE_DISBURSEMENT);
    expect(app.see('Your actions')).toBe(true);
    expect(app.see('Done by others (customer, operations)')).toBe(true);
    // Each row carries its owner chip.
    const chips = app.tree.root.findAllByType(StatusChip).map(c => c.props.label);
    ['You', 'Customer', 'Operations', 'System'].forEach(owner => expect(chips).toContain(owner));
    expect(cardText(app)).toContain('Do this now');
    expect(cardText(app)).toContain('Sign the centre declaration');

    await app.press('Sign centre declaration');
    await app.press('Photo');
    await app.press('I confirm the members above');
    await app.press('Save declaration');
    app.expectRoute(R.PRE_DISBURSEMENT);
    expect(cardText(app)).toContain('Waiting');
    expect(cardText(app)).toContain('All yours is done · waiting for Operations to mark ready');
    await app.unmount();
  });

  test('pre-disbursement (autopay): send the eSign link, then wait for the customer to approve the mandate', async () => {
    const app = await launch(R.PRE_DISBURSEMENT, { repaymentMode: 'autopay' });
    expect(cardText(app)).toContain('Do this now');
    expect(cardText(app)).toContain('Send the eSign link to Rekha');
    await app.press('Send eSign link by SMS');
    await app.press('Refresh status');
    await app.wait(800);
    await app.press('Refresh status');
    await app.wait(800);
    await app.press('Done', { exact: true });
    app.expectRoute(R.PRE_DISBURSEMENT);
    expect(cardText(app)).toContain('Waiting');
    expect(cardText(app)).toContain('Rekha approves the autopay mandate');
    await app.unmount();
  });

  test('application status (sent back): the card counts the items left and flips to resend once all are fixed', async () => {
    const app = await launch(R.APPLICATION_STATUS, { scenario: 'sentBack' });
    expect(cardText(app)).toContain('Fix 1 of 2 items, then resend');
    await app.press('Fix', { exact: true });
    app.expectRoute(R.LOAN_APPLICATION);
    await app.back();
    expect(cardText(app)).toContain('All fixed · resend to credit');
    await app.unmount();
  });

  test('disbursement: the card names what needs the officer and drops each task once done', async () => {
    const app = await launch(R.DISBURSEMENT);
    await app.wait(2000);
    expect(cardText(app)).toContain('3 payouts pending · 2 need you');
    expect(cardText(app)).toContain("Fix the bank name for Geeta, resend Kamla's autopay link");
    await app.press('Resend link');
    expect(cardText(app)).toContain('3 payouts pending · 1 need you');
    await app.press('Update bank');
    await app.press('Verify account');
    await app.wait(900);
    expect(cardText(app)).toContain('Waiting');
    expect(cardText(app)).toContain('none need you');
    await app.unmount();
  });

  test('disbursement (finance): retry the failed transfer, then nothing is left', async () => {
    const app = await launch(R.DISBURSEMENT, { role: 'finance' });
    await app.wait(2000);
    expect(cardText(app)).toContain('Retry 1 failed transfer');
    await app.press('Retry transfer');
    expect(cardText(app)).toContain('All set');
    await app.unmount();
  });

  test('mandate: an invalid UPI id turns the waiting card into a task', async () => {
    const app = await launch(R.MANDATE);
    expect(cardText(app)).toContain('Rekha approves the autopay link');
    const input = hosts(app, p => typeof p.onChangeText === 'function' && p.value === 'rekha.bind@oksbi').pop()!;
    await act(() => input.props.onChangeText('rekha'));
    expect(cardText(app)).toContain('Do this now');
    expect(cardText(app)).toContain('Enter a valid UPI ID');
    await app.unmount();
  });

  test('esign: the card counts signatures and is done once both have signed', async () => {
    const app = await launch(R.ESIGN);
    expect(cardText(app)).toContain('1 of 2 signed');
    await app.press('Refresh status');
    await app.wait(800);
    await app.press('Refresh status');
    await app.wait(800);
    expect(cardText(app)).toContain('All set');
    expect(cardText(app)).toContain('Both have signed the loan agreement');
    await app.unmount();
  });

  test('collect: the card is the tap target for the next meeting', async () => {
    const app = await launch(R.COLLECT);
    await app.wait(2000);
    expect(cardText(app)).toContain('Next meeting · Rampur Center 04 at 10:00');
    expect(cardText(app)).toContain('Tap to start');
    await app.press('Next meeting');
    app.expectRoute(R.CENTER_MEETING);
    expect(cardText(app)).toContain('Collect from 6 more members');
    expect(cardText(app)).toContain('14 of 20 paid');
    await app.unmount();
  });

  test('acronyms are spelled out on first mention', async () => {
    const kfs = await launch(R.KFS);
    expect(kfs.see('Key Fact Statement (KFS)')).toBe(true);
    await kfs.unmount();

    const overdue = await launch(R.OVERDUE);
    await overdue.wait(2000);
    expect(overdue.see('days past due (DPD)')).toBe(true);
    await overdue.unmount();

    const done = await launch(R.DISBURSEMENT);
    await done.wait(2000);
    await done.press('Completed (12)');
    expect(done.see('UTR is the bank’s transfer reference number.')).toBe(true);
    await done.unmount();
  });
});
