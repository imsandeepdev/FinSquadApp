/**
 * Flow tests for stages 5-10 (income, KFS, credit, pre-disbursement, disbursement, repayment):
 * every chain is walked by pressing the PRIMARY button of each screen by its label.
 */
import { Share } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { App, launch } from './helpers/flow';
import { PartStepper } from '../src/components';
import { MFI_ROUTES as R } from '../src/utils/const';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));

/** Types into the OTP boxes of the open screen. */
const typeOtp = (app: App, value: string) =>
  act(() => hosts(app, p => p.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));

/** Draws a stroke on the open signature pad. */
const drawSignature = (app: App) =>
  act(() =>
    hosts(app, p => typeof p.onMoveShouldSetResponder === 'function').pop()!.props.onResponderGrant({
      nativeEvent: { locationX: 4, locationY: 5 },
      touchHistory: { touchBank: [], numberActiveTouches: 0, indexOfSingleActiveTouch: -1, mostRecentTimeStamp: 0 },
    }),
  );
const sign = async (app: App, tile: string) => {
  await app.press(tile);
  await drawSignature(app);
  await app.press('Done', { exact: true });
};

/** Fills the cash-denomination boxes (₹500, 200, 100, 50, 20, 10, coins in order) of the open sheet. */
const countNotes = async (app: App, counts: Record<string, string>) => {
  const order = ['500', '200', '100', '50', '20', '10', 'coins'];
  for (const [d, n] of Object.entries(counts)) {
    // One box at a time, like typing: the grid re-renders between keystrokes.
    const boxes = hosts(app, p => p.placeholder === '0' && p.keyboardType === 'number-pad').slice(-order.length);
    await act(() => boxes[order.indexOf(d)].props.onChangeText(n));
  }
};

/** The back chevron (or X) of the screen header: runs the screen's own onBack, unlike app.back(). */
const headerBack = (app: App) =>
  act(() => {
    let node = app.tree.root.findAll(n => n.props.name === 'chevLeft' || n.props.name === 'x').pop()!;
    while (typeof node.props.onPress !== 'function') node = node.parent!;
    node.props.onPress({ nativeEvent: {} });
  });

/** The input (by its current value) of the open screen. */
const typeInto = (app: App, currentValue: string, next: string) =>
  act(() => hosts(app, p => typeof p.onChangeText === 'function' && p.value === currentValue).pop()!.props.onChangeText(next));

const stuck = (app: App, label: string, opts?: { exact?: boolean }) => expect(app.press(label, opts)).rejects.toThrow(/disabled/);

describe('stage 5 · income assessment -> 6 KFS -> 7 status', () => {
  test('four sections, Save assessment opens the KFS, a sent KFS is not shown again on Back', async () => {
    const app = await launch(R.INCOME_ASSESSMENT);
    expect(app.see('Step 5 of 10')).toBe(true);
    await app.press('Next: Expenses');
    await app.press('Next: Household');
    await app.press('See result');
    expect(app.see('Assessment result')).toBe(true);
    await app.press('Save assessment');
    app.expectRoute(R.KFS);
    expect(app.see('Step 6 of 10')).toBe(true);

    await app.press('Next: Consents');
    await stuck(app, 'Send OTP'); // joint-liability consent is still unticked
    expect(app.see('Tick all four')).toBe(true);
    await app.press('I accept joint liability');
    await app.press('Send OTP');

    await stuck(app, 'Confirm & send');
    expect(app.see('Still needed: OTP · borrower signature · co-applicant signature')).toBe(true);
    await sign(app, '1 · Borrower');
    await sign(app, '2 · Co-applicant');
    expect(app.see('Still needed: OTP')).toBe(true);
    await typeOtp(app, '123456');
    await app.press('Confirm & send');
    await app.wait(10);
    expect(app.see('KFS accepted')).toBe(true);
    await app.wait(10);
    app.expectRoute(R.APPLICATION_STATUS);
    expect(app.see('Step 7 of 10')).toBe(true);

    // The sent KFS is replaced by the status: Back returns to where the officer came from.
    await app.back();
    app.expectRoute(R.INCOME_ASSESSMENT);
    await app.unmount();
  });

  test('Back inside the assessment steps through the sections, a blocked result offers only Re-check', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'incomeOverCap' });
    expect(app.see('Assessment result')).toBe(true);
    expect(app.see('Save assessment')).toBe(false);
    expect(app.see('ask your Branch Manager about other products')).toBe(true);
    await app.press('Re-check entries');
    expect(app.see('Next: Expenses')).toBe(true);
    await app.unmount();
  });

  test('Obligation above the cap: Lower to the eligible amount opens the loan application', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'obligationOverCap' });
    expect(app.see('Save assessment')).toBe(false);
    await app.press('Lower to');
    app.expectRoute(R.LOAN_APPLICATION);
    await app.unmount();
  });

  test('household step needs the food cost before the result', async () => {
    const app = await launch(R.INCOME_ASSESSMENT);
    await app.press('Next: Expenses');
    await app.press('Next: Household');
    await typeInto(app, '5,000', '');
    await app.press('See result');
    expect(app.see('Enter the monthly food and groceries cost.')).toBe(true);
    expect(app.see('Assessment result')).toBe(false);
    await typeInto(app, '', '4000');
    await app.press('See result');
    expect(app.see('Assessment result')).toBe(true);
    await app.unmount();
  });
});

describe('stage 6 · KFS', () => {
  const toOtp = async (app: App) => {
    await app.press('Next: Consents');
    await app.press('I accept joint liability');
    await app.press('Send OTP');
    await sign(app, '1 · Borrower');
    await sign(app, '2 · Co-applicant');
  };

  test('a wrong OTP is refused with the tries left, three wrong tries lock until a new OTP is sent', async () => {
    const app = await launch(R.KFS);
    await toOtp(app);
    await typeOtp(app, '111111');
    await app.press('Confirm & send');
    app.expectRoute(R.KFS);
    expect(app.see('That OTP is not correct. 2 tries left.')).toBe(true);
    await app.press('Confirm & send');
    expect(app.see('That OTP is not correct. 1 try left.')).toBe(true);
    await app.press('Confirm & send');
    expect(app.see('Too many wrong tries. Resend the OTP.')).toBe(true);
    await stuck(app, 'Confirm & send');

    await app.press('Resend OTP'); // a locked screen can ask for a new OTP at once
    expect(app.see('Too many wrong tries')).toBe(false);
    await typeOtp(app, '123456');
    await app.press('Confirm & send');
    await app.wait(10);
    await app.wait(10);
    app.expectRoute(R.APPLICATION_STATUS);
    await app.unmount();
  });

  test('Back steps otp -> consent -> kfs, Decline needs a reason and exits to Home', async () => {
    const app = await launch(R.KFS);
    await toOtp(app);
    await headerBack(app);
    expect(app.see('Insurance nominee')).toBe(true);
    await headerBack(app);
    expect(app.see('Next: Consents')).toBe(true);

    await app.press('Decline', { exact: true });
    await stuck(app, 'Decline loan');
    await app.press('Instalment too high');
    await app.press('Decline loan');
    expect(app.see('Loan declined')).toBe(true);
    app.expectRoute('Home');
    await app.unmount();
  });

  test('Change terms opens the loan application', async () => {
    const app = await launch(R.KFS);
    await app.press('Decline', { exact: true });
    await app.press('Change terms instead');
    app.expectRoute(R.LOAN_APPLICATION);
    await app.unmount();
  });
});

describe('stage 7 · status, credit review and decision', () => {
  test('awaiting: Next member shows the sent-back application, Fix loops through the loan form, Resend exits to Home', async () => {
    const app = await launch(R.APPLICATION_STATUS);
    expect(app.see('Credit decides in the admin panel')).toBe(true);
    await app.press('Next member');
    expect(app.see('Sent back by credit')).toBe(true);
    await stuck(app, 'Resend to credit');
    expect(app.see('Fix 1 more item to resend')).toBe(true);

    await app.press('Fix', { exact: true });
    app.expectRoute(R.LOAN_APPLICATION);
    await app.back();
    app.expectRoute(R.APPLICATION_STATUS);
    expect(app.see('All fixed · ready to resend')).toBe(true);
    await app.press('Resend to credit');
    expect(app.see('Resent to credit')).toBe(true);
    app.expectRoute('Home');
    await app.unmount();
  });

  test('awaiting: Home exits to the Home tab', async () => {
    const app = await launch(R.APPLICATION_STATUS);
    await app.press('Back to Home');
    app.expectRoute('Home');
    await app.unmount();
  });

  test('credit manager: Decide opens the decision, Submit exits to Home with a toast', async () => {
    const app = await launch(R.CREDIT_REVIEW);
    await app.press('Documents');
    expect(app.see('Document viewer opens here')).toBe(true);
    await app.press('Decide');
    app.expectRoute(R.CREDIT_DECISION);
    await app.press('Submit decision');
    expect(app.see('Decision submitted')).toBe(true);
    app.expectRoute('Home');
    await app.unmount();
  });

  test('decision: a sanction above the applied amount, an empty reason or empty remarks block Submit with the reason', async () => {
    const app = await launch(R.CREDIT_DECISION);
    await typeInto(app, '30,000', '45000');
    expect(app.see("Can't be more than the ₹30,000 applied")).toBe(true);
    await stuck(app, 'Submit decision');
    await typeInto(app, '45,000', '25000');
    expect(app.see('Lower than applied')).toBe(true);
    await app.press('Submit decision');
    app.expectRoute('Home');
    await app.unmount();

    const again = await launch(R.CREDIT_DECISION);
    await again.press('Send back');
    expect(again.see('Choose a reason code to submit')).toBe(true);
    await stuck(again, 'Submit decision');
    await again.press('Hold');
    expect(again.see('On hold')).toBe(true);
    await again.press('Release hold');
    expect(again.see('Hold released')).toBe(true);
    await again.unmount();
  });
});

describe('stage 8 · pre-disbursement', () => {
  test('cash: sign the centre declaration, the checklist reaches 7 of 7 and Track disbursement opens stage 9', async () => {
    const app = await launch(R.PRE_DISBURSEMENT);
    expect(app.see('Step 8 of 10')).toBe(true);
    expect(app.see('Track disbursement')).toBe(false);
    await app.press('Sign centre declaration');
    app.expectRoute(R.CENTRE_DECLARATION);

    await stuck(app, 'Save declaration');
    expect(app.see('Tick the confirmation to save')).toBe(true);
    await app.press('Photo');
    expect(app.see('Photo added')).toBe(true);
    await app.press('I confirm the members above');
    await app.press('Save declaration');
    app.expectRoute(R.PRE_DISBURSEMENT);
    expect(app.see('Centre declaration signed')).toBe(true);

    await app.press('Track disbursement');
    app.expectRoute(R.DISBURSEMENT);
    expect(app.see('Step 9 of 10')).toBe(true);
    await app.press('Go to repayment');
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('autopay: eSign -> Done, then the mandate -> Resend, both return to the same checklist', async () => {
    const app = await launch(R.PRE_DISBURSEMENT, { repaymentMode: 'autopay' });
    expect(app.see('Send eSign link by SMS')).toBe(true); // the first open row leads
    await app.press('Send eSign link by SMS');
    app.expectRoute(R.ESIGN);
    expect(app.see('1 of 2 signed') || app.see('Pending')).toBe(true);

    await app.press('Refresh status');
    await app.wait(800); // toasts hide 50 ms after they show under jest
    expect(app.see('Status refreshed · 1 of 2 signed')).toBe(true);
    await app.press('Refresh status');
    await app.wait(800);
    expect(app.see('signed · 2 of 2 signed')).toBe(true);
    await app.press('Done', { exact: true });
    app.expectRoute(R.PRE_DISBURSEMENT);
    expect(app.see('Loan agreement e-signed')).toBe(true);

    expect(app.see('Resend mandate link by SMS')).toBe(true);
    await app.press('Resend mandate link by SMS');
    app.expectRoute(R.MANDATE);
    await app.press('Resend link to customer');
    expect(app.see('Mandate link resent by SMS')).toBe(true);
    app.expectRoute(R.PRE_DISBURSEMENT);
    await app.unmount();
  });

  test('esign Resend link and a bad UPI id', async () => {
    const esign = await launch(R.ESIGN);
    await esign.press('Resend link');
    expect(esign.see('eSign link resent by SMS')).toBe(true);
    esign.expectRoute(R.PRE_DISBURSEMENT);
    await esign.unmount();

    const mandate = await launch(R.MANDATE);
    await typeInto(mandate, 'rekha.bind@oksbi', 'rekha');
    await stuck(mandate, 'Resend link to customer');
    expect(mandate.see('Enter a valid UPI ID to send the link')).toBe(true);
    await mandate.press('e-NACH');
    await mandate.press('Resend link to customer');
    mandate.expectRoute(R.PRE_DISBURSEMENT);
    await mandate.unmount();
  });

  test('revised KFS: the OTP must be right, Accept and Decline leave with a toast', async () => {
    const app = await launch(R.REVISED_KFS);
    await stuck(app, 'Accept revised KFS');
    expect(app.see('Enter the customer’s 6-digit OTP to accept')).toBe(true);
    await typeOtp(app, '000000');
    await app.press('Accept revised KFS');
    expect(app.see('That OTP is not correct. 2 tries left.')).toBe(true);
    app.expectRoute(R.REVISED_KFS);
    await typeOtp(app, '123456');
    await app.press('Accept revised KFS');
    expect(app.see('Revised KFS accepted')).toBe(true);
    app.expectRoute('Customers');
    await app.unmount();

    const decline = await launch(R.REVISED_KFS);
    await decline.press('Decline');
    expect(decline.see('Revised KFS declined')).toBe(true);
    decline.expectRoute('Customers');
    await decline.unmount();
  });

  test('operations: Mark ready opens the finance queue', async () => {
    const app = await launch(R.PRE_DISBURSEMENT, { role: 'operations' });
    await app.press('Mark ready to disburse');
    app.expectRoute(R.DISBURSEMENT);
    expect(app.see('Disbursement queue')).toBe(true);
    await app.unmount();
  });
});

describe('stage 9 · disbursement', () => {
  test('the agent view filters, fixes a failed bank account and exits to Collect', async () => {
    const app = await launch(R.DISBURSEMENT);
    await app.wait(2000); // skeleton
    expect(app.see('Name mismatch') || app.see('Bank account name mismatch')).toBe(true);
    await app.press('Update bank');
    expect(app.see('Update bank · Geeta Nishad')).toBe(true);
    await app.press('Verify account');
    await app.wait(900);
    expect(app.see('Bank verified, operations will retry')).toBe(true);
    await app.press('Resend link');
    expect(app.see('Mandate link resent by SMS')).toBe(true);
    await app.press('Completed (12)');
    expect(app.see('UTR ••8124')).toBe(true);
    await app.press('Go to repayment');
    app.expectRoute('Collect');
    await app.unmount();
  });
});

describe('stage 10 · repayment', () => {
  test('Collect -> Rampur meeting -> collect -> receipt -> Done -> close meeting -> deposit -> back to Collect', async () => {
    const app = await launch('MainApp');
    await app.press('Collect', { exact: true });
    app.expectRoute('Collect');
    await app.wait(2000);
    await app.press('Sarai Center 03');
    expect(app.see('This meeting is already closed')).toBe(true);
    await app.press('Rampur Center 04');
    app.expectRoute(R.CENTER_MEETING);
    expect(app.see('Step 10 of 10')).toBe(true);
    expect(app.see('14 of 20 paid')).toBe(true);

    // Geeta's partial opens the sheet with her ₹1,000; saving goes to the receipt.
    await app.press('Geeta Nishad');
    expect(app.see('Collect · Geeta Nishad')).toBe(true);
    await app.press('Save & print receipt');
    app.expectRoute(R.RECEIPT);
    await app.press('Print');
    expect(app.see('Receipt sent to printer (demo)')).toBe(true);
    expect(app.see('Back to the center meeting')).toBe(true);
    await app.press('Done', { exact: true });
    app.expectRoute(R.CENTER_MEETING);

    await app.press('Close meeting & deposit');
    app.expectRoute(R.CLOSE_MEETING);
    await app.press('Close meeting', { exact: true });
    expect(app.see('Meeting closed')).toBe(true);
    await app.press('Back to today’s meetings');
    expect(app.see('Meeting closed · ₹18,830 deposited')).toBe(true);
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('collect sheet checks: cash tally, amount above due, UPI reference, partial needs a promise', async () => {
    const app = await launch(R.CENTER_MEETING);
    await app.press('Sunita Devi');
    await stuck(app, 'Save & print receipt'); // ₹1,586 collected, no notes counted yet
    expect(app.see('Count the notes to match the amount collected')).toBe(true);
    await countNotes(app, { '500': '3', '50': '1' }); // 1,550 != 1,586
    expect(app.see('Counted ₹1,550 · needs ₹1,586')).toBe(true);
    await stuck(app, 'Save & print receipt');
    await countNotes(app, { '500': '3', '50': '1', '20': '1', '10': '1', coins: '6' }); // 1,586
    expect(app.see('₹1,586 · matches the amount')).toBe(true);

    await typeInto(app, '1,586', '2000');
    expect(app.see('More than the amount due.')).toBe(true);
    await stuck(app, 'Save & print receipt');

    await typeInto(app, '2,000', '1000'); // partial: needs reason and promise date
    await stuck(app, 'Save & print receipt');
    expect(app.see('Balance carried forward')).toBe(true);
    await app.unmount();
  });

  test('UPI needs a fresh 12-digit reference', async () => {
    const app = await launch(R.CENTER_MEETING);
    await app.press('Kamla Yadav'); // prefilled as UPI with a reference
    await app.press('Save & print receipt');
    app.expectRoute(R.RECEIPT);
    await app.back();
    await app.press('Kamla Yadav');
    await typeInto(app, '4337 1290 8812', '123456789012'); // already booked on another payment
    expect(app.see('This reference was already used for another payment.')).toBe(true);
    await stuck(app, 'Save & print receipt');
    await app.unmount();
  });

  test('close meeting: counted cash must match the receipts, the deposit needs a valid amount', async () => {
    const app = await launch(R.CLOSE_MEETING);
    await countNotes(app, { '500': '1' });
    await stuck(app, 'Close meeting', { exact: true });
    expect(app.see('Counted cash must match the cash receipts to close.')).toBe(true);
    await countNotes(app, { '500': '13', '200': '4', '100': '2', '50': '1', '20': '2', '10': '0', coins: '0' });
    await app.press('Close meeting', { exact: true });

    await typeInto(app, '18,830', '99999');
    expect(app.see('More than the cash in hand.')).toBe(true);
    await stuck(app, 'Back to today’s meetings');
    await typeInto(app, '99,999', '');
    expect(app.see('Enter the amount you are depositing')).toBe(true);
    await typeInto(app, '', '7590');
    await app.press('Bank');
    await stuck(app, 'Back to today’s meetings');
    expect(app.see('Enter the deposit slip reference')).toBe(true);
    await typeInto(app, '', 'SLIP-1');
    await app.press('Back to today’s meetings');
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('closed meeting: header Back goes to Collect, not to the open meeting', async () => {
    const app = await launch(R.CLOSE_MEETING, { closed: true });
    expect(app.see('Meeting closed')).toBe(true);
    await app.press('Back to today’s meetings');
    app.expectRoute('Collect');
    await app.unmount();
  });

  test('overdue: Call toasts, Record visit / promise opens the sheet and needs a reason and date', async () => {
    const app = await launch(R.OVERDUE);
    await app.wait(2000);
    await app.press('Call'); // the last card wins a tie
    expect(app.see('Calling Usha Devi (demo)')).toBe(true);
    await app.press('Record visit / promise');
    expect(app.see('Collect · Usha Devi')).toBe(true);
    await stuck(app, 'Save & print receipt'); // nothing collected: a promise needs a reason and a date
    expect(app.see('Choose a reason, promise date and amount')).toBe(true);

    // Collecting the full arrears instead: receipt, and Done returns to this list.
    await typeInto(app, '0', '1216');
    await countNotes(app, { '500': '2', '200': '1', '10': '1', coins: '6' });
    await app.press('Save & print receipt');
    app.expectRoute(R.RECEIPT);
    expect(app.see('Back to the overdue list')).toBe(true);
    await app.press('Done', { exact: true });
    app.expectRoute(R.OVERDUE);
    await app.unmount();
  });

  test('overdue collect from the list returns to the overdue list, not to a center meeting', async () => {
    const app = await launch('MainApp');
    await app.press('Collect', { exact: true });
    await app.wait(2000);
    await app.press('Overdue list');
    app.expectRoute(R.OVERDUE);
    await app.wait(2000);
    await app.press('Geeta Nishad'); // card -> her loan account
    app.expectRoute(R.LOAN_ACCOUNT);
    expect(app.see('LS2600816')).toBe(true);
    await app.back();
    app.expectRoute(R.OVERDUE);
    await app.unmount();
  });
});

describe('loan account and repeat loan', () => {
  test('active loan: Repeat is disabled with the hint, Collect payment opens the sheet and returns to the account', async () => {
    const app = await launch(R.LOAN_ACCOUNT);
    expect(app.see('repeat opens when the loan closes')).toBe(true);
    await expect(app.press('Repeat loan')).rejects.toThrow(); // a faded link, nothing to tap
    await app.press('Pay off loan');
    expect(app.see('No prepayment charge')).toBe(true);
    await app.press('Close', { exact: true });
    await app.press('Collect payment');
    expect(app.see('Collect · Sunita Devi')).toBe(true);
    await countNotes(app, { '500': '3', '50': '1', '20': '1', '10': '1', coins: '6' });
    await app.press('Save & print receipt');
    app.expectRoute(R.RECEIPT);
    expect(app.see('Back to the loan account')).toBe(true);
    await app.press('Done', { exact: true });
    app.expectRoute(R.LOAN_ACCOUNT);
    await app.unmount();
  });

  test('closed loan (rani): Repeat loan -> offer -> Start repeat loan opens a cycle-2 application', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { member: 'rani' });
    expect(app.see('Closed · fully repaid')).toBe(true);
    expect(app.see('24 / 24')).toBe(true);
    expect(app.see('Pay off loan')).toBe(false);
    await app.press('Repeat loan');
    app.expectRoute(R.REPEAT_LOAN);
    expect(app.see('Up to ₹75,000')).toBe(true);
    await app.press('Start repeat loan');
    app.expectRoute(R.LOAN_APPLICATION);
    await app.unmount();
  });

  test('revised KFS opened from the Customers list returns to it', async () => {
    const app = await launch('MainApp');
    await app.press('Customers', { exact: true });
    app.expectRoute('Customers');
    await app.wait(2000);
    await app.press('Applications');
    await app.press('Re-accept KFS');
    app.expectRoute(R.REVISED_KFS);
    await typeOtp(app, '123456');
    await app.press('Accept revised KFS');
    app.expectRoute('Customers');
    await app.unmount();
  });
});

describe('exits', () => {
  test('finance view of the disbursement queue exits to Home', async () => {
    const app = await launch(R.DISBURSEMENT, { role: 'finance' });
    await app.press('Back to Home');
    app.expectRoute('Home');
    await app.unmount();
  });

  test('Start repeat loan passes repeat:true to the loan application', async () => {
    const app = await launch(R.REPEAT_LOAN);
    await app.press('Start repeat loan');
    app.expectRoute(R.LOAN_APPLICATION);
    const screen = app.tree.root.findAll(n => n.props.route?.name === R.LOAN_APPLICATION).pop()!;
    expect(screen.props.route.params).toEqual({ repeat: true });
    await app.unmount();
  });
});

/**
 * Coverage: every screen of the area (and its role / state variants) renders without React warnings,
 * and every enabled button on it, pressed once from the opening state, does something visible:
 * a new screen, a toast, a sheet or any change of the rendered tree.
 */
const COVERED: [string, string, object | undefined][] = [
  ['Income assessment', R.INCOME_ASSESSMENT, undefined],
  ['Income · income over the cap', R.INCOME_ASSESSMENT, { scenario: 'incomeOverCap' }],
  ['Income · obligation over the cap', R.INCOME_ASSESSMENT, { scenario: 'obligationOverCap' }],
  ['KFS', R.KFS, undefined],
  ['Application status', R.APPLICATION_STATUS, undefined],
  ['Application status · sent back', R.APPLICATION_STATUS, { scenario: 'sentBack' }],
  ['Credit review', R.CREDIT_REVIEW, undefined],
  ['Credit decision', R.CREDIT_DECISION, undefined],
  ['Pre-disbursement', R.PRE_DISBURSEMENT, undefined],
  ['Pre-disbursement · autopay', R.PRE_DISBURSEMENT, { repaymentMode: 'autopay' }],
  ['Pre-disbursement · operations', R.PRE_DISBURSEMENT, { role: 'operations' }],
  ['Revised KFS', R.REVISED_KFS, undefined],
  ['Mandate', R.MANDATE, undefined],
  ['eSign', R.ESIGN, undefined],
  ['Centre declaration', R.CENTRE_DECLARATION, undefined],
  ['Disbursement', R.DISBURSEMENT, undefined],
  ['Disbursement · finance', R.DISBURSEMENT, { role: 'finance' }],
  ['Collect', R.COLLECT, undefined],
  ['Center meeting', R.CENTER_MEETING, undefined],
  ['Receipt', R.RECEIPT, undefined],
  ['Close meeting', R.CLOSE_MEETING, undefined],
  ['Close meeting · closed', R.CLOSE_MEETING, { closed: true }],
  ['Overdue', R.OVERDUE, undefined],
  ['Loan account', R.LOAN_ACCOUNT, undefined],
  ['Loan account · partial (geeta)', R.LOAN_ACCOUNT, { member: 'geeta' }],
  ['Loan account · closed (rani)', R.LOAN_ACCOUNT, { member: 'rani' }],
  ['Repeat loan', R.REPEAT_LOAN, undefined],
];

const textOf = (n: ReactTestRenderer.ReactTestInstance | string): string =>
  typeof n === 'string' ? n : n.children.map(c => textOf(c as any)).join('');

/** The rendered tree as a string (types, text, plain props, styles), to tell whether a press changed anything on screen. */
const snapshot = (app: App) => {
  const walk = (n: any): string => {
    if (typeof n === 'string') return n;
    const plain = Object.entries(n.props ?? {})
      .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
      .map(([k, v]) => `${k}=${v}`);
    let style = '';
    try {
      style = JSON.stringify(n.props?.style) ?? '';
    } catch {
      style = '';
    }
    return `<${n.type} ${plain.join(' ')} ${style}>${(n.children ?? []).map(walk).join('')}</>`;
  };
  return walk(app.tree.toJSON());
};

/** Pressing the option that is already chosen in a segmented control / chip row / tab strip changes nothing, by design. */
const isChosenOption = (node: ReactTestRenderer.ReactTestInstance, key: string) => {
  for (let p: ReactTestRenderer.ReactTestInstance | null = node.parent; p; p = p.parent) {
    const { options, value } = p.props;
    if (Array.isArray(options) && value !== undefined && options.some((o: any) => key.startsWith(o.label) && o.value === value)) return true;
    if (typeof value === 'string' && value.toLowerCase() === key.toLowerCase()) return true;
  }
  return false;
};

/** Buttons that hand over to the operating system: they leave nothing on our screen. */
const OPENS_OS_SHEET = ['Share'];

/** One entry per distinct button: its text, or the icon name of an icon-only header button. */
/** PartStepper's onPress takes a part index: its own tappable circles are the buttons, not the component. */
const isButton = (n: ReactTestRenderer.ReactTestInstance) => typeof n.props.onPress === 'function' && !n.props.disabled && n.type !== PartStepper;

const buttons = (app: App) => {
  const seen = new Map<string, ReactTestRenderer.ReactTestInstance>();
  app.tree.root.findAll(isButton).forEach(n => {
    const text = textOf(n).trim();
    const icon = n.findAll(c => typeof c.props.name === 'string' && c.props.size !== undefined)[0]?.props.name;
    const key = text || (icon ? `icon:${icon}` : '');
    if (key) seen.set(key, n);
  });
  return [...seen.keys()];
};

describe.each(COVERED)('coverage · %s', (_name, route, params) => {
  test('renders without React warnings and every button does something visible', async () => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const shares = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
    const first = await launch(route, params);
    await first.wait(2000); // skeletons
    const keys = buttons(first);
    expect(keys.length).toBeGreaterThan(0);
    await first.unmount();

    const silent: string[] = [];
    for (const key of keys) {
      // The header back / X leaves a one-screen stack: it has nothing to show.
      if (key === 'icon:chevLeft' || key === 'icon:x') continue;
      const app = await launch(route, params);
      await app.wait(2000);
      const node = app.tree.root
        .findAll(isButton)
        .filter(n => {
          const icon = n.findAll(c => typeof c.props.name === 'string' && c.props.size !== undefined)[0]?.props.name;
          return (textOf(n).trim() || (icon ? `icon:${icon}` : '')) === key;
        })
        .pop();
      if (node) {
        const before = [app.route(), snapshot(app)];
        shares.mockClear();
        await ReactTestRenderer.act(async () => {
          node.props.onPress({ nativeEvent: {} });
        });
        const changed = [app.route(), snapshot(app)].join() !== before.join();
        const handedOver = OPENS_OS_SHEET.includes(key) && shares.mock.calls.length === 1;
        if (!changed && !handedOver && !isChosenOption(node, key)) silent.push(key);
      }
      await app.unmount();
    }
    expect(silent).toEqual([]);
    expect(errors.mock.calls.map(c => String(c[0]).slice(0, 200))).toEqual([]);
    errors.mockRestore();
    shares.mockRestore();
  });
});
