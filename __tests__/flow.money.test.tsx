/**
 * After credit's approval against the fake agent API, seeded with the backend's own sample answers: payout papers and co-applicant
 * (40 to 58), collection (59 to 63) and cash in hand (64 to 66). The main point: money is never saved twice.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle, sign } from './helpers/flow';
import { money } from './helpers/fakeMoney';
import { MFI_ROUTES as R } from '../src/utils/const';
import { AppDropdown, DenominationGrid } from '../src/components';
import { authRequests } from '../src/reduxSaga/Slice/auth/authSlice';
import { collectRequests } from '../src/reduxSaga/Slice/collect/collectSlice';
import { payoutRequests } from '../src/reduxSaga/Slice/payout/payoutSlice';
import { store } from '../src/reduxSaga/Store';
import { keepPending, loadPending } from '../src/reduxSaga/Config';
import { pendingDepositKey, pendingPaymentKey } from '../src/reduxSaga/Helper/collect/collectHelper';

jest.useFakeTimers();

const LOAN = 8;
const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const sent = (method: string, path: RegExp) => fake.calls.filter(c => c.method === method && path.test(c.path));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const count = (app: App, notes: Record<string, string>) => act(() => app.tree.root.findAllByType(DenominationGrid).pop()!.props.onChange(notes));
/** Holds back the answer of the next call to `path` until the returned function runs. */
const holdAnswer = (path: RegExp) => {
  const real = globalThis.fetch;
  let release!: () => void;
  const gate = new Promise<void>(ok => { release = ok; });
  (globalThis as any).fetch = async (url: string, init: any) => {
    const answer = await real(url, init);
    if (path.test(url)) {
      (globalThis as any).fetch = real;
      await gate;
    }
    return answer;
  };
  return release;
};
/** The secure storage cannot be read for `service` until something is removed there. */
const breakStorage = (service: string) => {
  const kc = require('react-native-keychain');
  const [get, reset] = [kc.getGenericPassword.getMockImplementation(), kc.resetGenericPassword.getMockImplementation()];
  const restore = () => {
    kc.getGenericPassword.mockImplementation(get);
    kc.resetGenericPassword.mockImplementation(reset);
  };
  kc.getGenericPassword.mockImplementation(async (o: any) => {
    if (o?.service?.includes(service)) throw new Error('decrypt failed');
    return get(o);
  });
  kc.resetGenericPassword.mockImplementation(async (o: any) => {
    if (o?.service?.includes(service)) restore();
    return reset(o);
  });
  return restore;
};
const typeOtp = (app: App, value: string) =>
  act(() => app.tree.root.findAll(n => typeof n.type === 'string' && n.props.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));

beforeEach(async () => {
  await keepPending(pendingPaymentKey(fake.USER.id, LOAN), null);
  await keepPending(pendingDepositKey(fake.USER.id), null);
});

describe('payout papers (47 to 57)', () => {
  test('the checklist is the server’s; bank, agreement, Autopay and the declaration are completed one after another', async () => {
    const app = await launch(R.PRE_DISBURSEMENT, { customerId: 1649 });
    expect(app.see('3 of 6 checks done')).toBe(true);
    expect(app.see('₹14,823')).toBe(true);

    // 48: checked on the phone first, then a closed account (200, Failed), then her own.
    await app.press('Add the bank account');
    await app.type('9 to 18 digits', '12345');
    await app.press('Check the account');
    expect(app.see('An account number has 9 to 18 digits.')).toBe(true);
    expect(sent('POST', /bank-accounts$/)).toHaveLength(0);
    for (const [digits, seen] of [['50105932222', 'this account is closed'], ['50105933456', '₹1 checked']] as const) {
      await app.type('9 to 18 digits', digits);
      await app.type('Type it once more', digits);
      await app.type('SBIN0001234', 'sbin0001234');
      await app.press('Check the account');
      expect(app.see(seen)).toBe(true);
    }
    expect(sent('POST', /bank-accounts$/)[1].body).toEqual({ accountNumber: '50105933456', ifsc: 'SBIN0001234', accountHolderName: 'Sunita Devi', accountType: 'Savings' });
    // The number is nowhere in the store.
    expect(JSON.stringify(store.getState())).not.toContain('50105933456');

    // 50, 51, 54: sent, waiting for the customer, signed.
    await app.press('Loan agreement', { exact: true });
    app.expectRoute(R.ESIGN);
    await app.press('Send for signature');
    expect(app.see('Sunita must sign')).toBe(true);
    await app.press('Resend link');
    expect(app.see('the link was sent less than a minute ago')).toBe(true);
    // "Open on this phone" shows the signing page inside the app; closing it asks the server for the news (54), like Refresh.
    const page = () => app.tree.root.findAll(n => (n.type as unknown) === 'WebView');
    expect(page()).toHaveLength(0);
    await app.press('Open on this phone');
    expect(page()[0].props.source).toEqual({ uri: 'https://sign.test/1' });
    expect(page()[0].props.sharedCookiesEnabled).toBe(true);
    const asked = fake.calls.length;
    await ReactTestRenderer.act(async () => { app.tree.root.findAll(n => n.props.accessibilityLabel === 'Close this page' && typeof n.props.onPress === 'function')[0].props.onPress(); await settle(); });
    expect(page()).toHaveLength(0);
    expect(fake.calls.length).toBeGreaterThan(asked);
    expect(app.see('Everyone has signed the agreement')).toBe(true);
    // A finished paper has a way on: back to the checklist, which has the next task.
    await app.press('Continue with the payout papers');
    app.expectRoute(R.PRE_DISBURSEMENT);

    // 49, 52
    await app.press('Autopay');
    expect(sent('PUT', /repayment-mode$/)[0].body).toEqual({ mode: 'AUTOPAY' });
    // 56, 57: the leader must be there, the text read out, then signed.
    await app.press('Sign the declaration');
    app.expectRoute(R.CENTRE_DECLARATION);
    await stuck(app, 'Save the declaration');
    await app.press('I read the points out to the members');
    await app.press('Sunita Devi');
    await app.press('Tap to sign or give a thumb impression');
    await sign(app);
    await app.press('Save the declaration');
    expect(sent('POST', /declaration$/)[0].body).toEqual(expect.objectContaining({ language: 'hi', version: 'centre-decl-hi-v1', membersPresent: [900819], readAloud: true, latitude: 26.8512 }));
    app.expectRoute(R.PRE_DISBURSEMENT);

    await app.press('Set up Autopay');
    await app.type('name@bank', 'sunita@oksbi');
    await app.press('Send the link');
    expect(sent('POST', /\/mandate$/)[0].body).toEqual({ mandateType: 'UPI_AUTOPAY', vpa: 'sunita@oksbi' });
    await app.press('Refresh');
    expect(app.see('Autopay is approved')).toBe(true);
    expect(app.see('Nothing more for you here · operations pays out next')).toBe(true);
    await app.press('Back to the payout papers');
    app.expectRoute(R.PRE_DISBURSEMENT);
    expect(app.see('All papers are done: Operations pays the loan')).toBe(true);
    // Nothing left for the officer: the main button leads to the next stage's list, with Refresh beside it.
    expect(app.see('Refresh')).toBe(true);
    await app.press('See the disburse status');
    app.expectRoute(R.PAYOUTS);
    await app.unmount();
  }, 30000); // the whole of stage 8 in one walk

  test('paid: the UTR and the way to the loan; payout started: nothing can be changed', async () => {
    const app = await launch(R.PRE_DISBURSEMENT, { customerId: 1649 }, {
      setup: () => Object.assign(money().papers, { payoutStarted: true, loanAccountId: LOAN, payoutStatus: { state: 'PAID', owner: null, text: 'Paid', action: null, netAmount: 14823, utr: 'UTR77', paidAt: '2026-12-20T13:16:59.815Z' } }),
    });
    expect(app.see('UTR UTR77')).toBe(true);
    expect(app.see('Add the bank account')).toBe(false);
    await app.press('Open the loan');
    app.expectRoute(R.LOAN_ACCOUNT);
    await app.unmount();
  });

  test('co-applicant: consent read out with OTP, Aadhaar, credit report (41 to 46); the Aadhaar number is not kept', async () => {
    const app = await launch(R.CO_APPLICANT, { customerId: 1649 });
    for (const title of ['सह-आवेदक के रूप में जुड़ना', 'क्रेडिट रिपोर्ट की जांच', 'आधार e-KYC (OTP)', 'उपयोग की शर्तें', 'निजता सूचना']) await app.press(title);
    await stuck(app, 'Send OTP'); // Hindi: not read out yet
    await app.press('I read the texts out to Ramesh');
    await app.press('Send OTP');
    await typeOtp(app, '000000');
    await app.press('Verify OTP');
    expect(app.see('4 tries left')).toBe(true);
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    const consent = sent('POST', /co-applicant\/otp\/verify$/)[1].body;
    expect(consent).toEqual(expect.objectContaining({ language: 'hi', readAloud: true }));
    expect(consent.consents).toContainEqual({ type: 'co_applicant', version: 'coapp-hi-v1' });

    await app.type('12 digits', fake.AADHAAR);
    await app.press('Send OTP');
    expect(sent('POST', /co-applicant\/aadhaar\/otp$/)[0].body).toEqual({ aadhaarNumber: fake.AADHAAR }); // same birth date: not sent
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    expect(JSON.stringify(store.getState())).not.toContain(fake.AADHAAR);
    await app.press('Run the credit check');
    expect(app.see('Co-applicant verified')).toBe(true);
    await app.unmount();
  });

  test('an Aadhaar OTP or a check that answers after another customer was opened is not stored under her', async () => {
    const app = await launch(R.CO_APPLICANT, { customerId: 1649 });
    const otpLater = holdAnswer(/co-applicant\/aadhaar\/otp$/);
    await act(() => store.dispatch(payoutRequests.sendCoApplicantAadhaar({ aadhaarNumber: fake.AADHAAR })));
    await act(() => store.dispatch(payoutRequests.fetchCoApplicant(1700)));
    await act(otpLater);
    expect(store.getState().payout).toEqual(expect.objectContaining({ customerId: 1700, aadhaarOtp: null }));

    const checkLater = holdAnswer(/co-applicant\/credit-check$/);
    await act(() => store.dispatch(payoutRequests.coApplicantCreditCheck()));
    Object.assign(money().co.coApplicant, { done: false, next: 'CONSENT' }); // the next customer's own co-applicant
    await act(() => store.dispatch(payoutRequests.fetchCoApplicant(1800)));
    await act(checkLater);
    expect(store.getState().payout.coApplicant!.coApplicant.done).toBe(false);
    await app.unmount();
  });

  test('payouts (58): the officer’s rows open the papers, a paid one its loan', async () => {
    const app = await launch(R.PAYOUTS);
    expect(app.see('₹29,646 still to be paid')).toBe(true);
    expect(app.see('With Operations')).toBe(true);
    await app.press('Open the papers');
    app.expectRoute(R.PRE_DISBURSEMENT);
    await app.back();
    await app.press('Completed');
    expect(app.see('UTR MOCK952208755923')).toBe(true);
    // Next step: nothing of the officer's is waiting here, so the footer leads to collections.
    await app.press('Go to collections');
    app.expectRoute('Collect');
    await app.unmount();
  });
});

describe('collection (59 to 63)', () => {
  const openSheet = async (over: object = {}) => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN }, over);
    await app.press('Collect payment');
    return app;
  };

  test('Collect tab: totals, cash in hand, loans by center; a row opens the loan', async () => {
    const app = await launch('MainApp');
    await app.press('Collect', { exact: true });
    app.expectRoute('Collect');
    expect(app.see('₹18,754')).toBe(true);
    expect(app.see('Center PZN716')).toBe(true);
    expect(app.see('7 days late')).toBe(true);
    await app.press('LS0000000008');
    app.expectRoute(R.LOAN_ACCOUNT);
    expect(app.see('Collect ₹364 now')).toBe(true);
    await app.unmount();
  });

  test('cash must match the notes, and at most `most`; the receipt shows and the screen takes the loan of the answer', async () => {
    const app = await openSheet();
    expect(sent('GET', /\/mobile\/cash$/)).toHaveLength(0); // no cash receipt waits yet: the cash is not asked for
    await stuck(app, 'Save ₹364');
    expect(app.see('Count the notes to match the amount')).toBe(true);
    await act(() => app.tree.root.findAll(n => n.props.title === 'Amount received' && n.props.onChangeText).pop()!.props.onChangeText('547'));
    expect(app.see('At most ₹546 now')).toBe(true);
    await act(() => app.tree.root.findAll(n => n.props.title === 'Amount received' && n.props.onChangeText).pop()!.props.onChangeText('364'));
    await count(app, { '100': '3', coins: '64' });
    const reads = sent('GET', /\/loans\/8$/).length;
    await app.press('Save ₹364');
    const body = sent('POST', /payments$/)[0].body;
    expect(body).toEqual({ amount: 364, mode: 'CASH', paidBy: 'SELF', denominations: { '100': 3, coins: 64 }, clientRef: expect.stringMatching(/^[A-Za-z0-9-]{8,64}$/) });
    expect(app.see('RCT-00000203')).toBe(true);
    // All that was due is in and it waits for the branch: the server says nothing can be collected, and from when (27 Dec 2026).
    expect(app.see('Nothing can be collected now')).toBe(true);
    expect(app.text()).toMatch(/can be collected from .*, once the last payment shows as Paid/);
    expect(sent('GET', /\/loans\/8$/)).toHaveLength(reads); // not read again
    // Received and waiting for the branch, nothing due: no button to take the same money again.
    expect(app.see('Collect payment')).toBe(false);
    expect(app.see('Collect in advance')).toBe(false);
    // The cash is still in hand: the next step is the deposit, with who takes it at the branch (64).
    expect(app.text()).toMatch(/Next: deposit ₹[\d,.]+ cash/);
    expect(app.text()).toMatch(/Hand it to .*Rajesh Tiwari · Branch Manager/);
    expect(app.see('Deposit cash')).toBe(true);
    expect(await loadPending(pendingPaymentKey(fake.USER.id, LOAN))).toBeNull();
    await app.unmount();
  });

  test('the cash could not be read after a cash payment: no deposit step from an old amount', async () => {
    const app = await openSheet({ setup: () => fake.api().failNext.set('GET /mobile/cash', 'network') });
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    expect(app.see('Nothing can be collected now')).toBe(true);
    expect(sent('GET', /\/mobile\/cash$/)).toHaveLength(1);
    expect(app.text()).not.toMatch(/Next: deposit/);
    expect(app.see('Deposit cash')).toBe(false);
    await app.unmount();
  });

  test('the answer is lost: no new payment can start, the same body goes again, also after logout, and nothing is saved twice', async () => {
    const app = await openSheet();
    money().loseAnswer = true;
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    expect(app.see('No answer yet for the last payment · ₹364 · Cash')).toBe(true);
    expect(app.see('Collect payment')).toBe(false);
    expect(money().payments.size).toBe(1);
    await app.unmount();

    // Log out and in again on this phone.
    await act(() => store.dispatch(authRequests.logout()));
    expect(store.getState().collect.pendingPayment).toBeNull();
    const kept: any = await loadPending(pendingPaymentKey(fake.USER.id, LOAN));
    expect(kept.amount).toBe(364);

    const before = [...money().payments.entries()];
    const again = await launch(R.LOAN_ACCOUNT, { loanId: LOAN }, { setup: () => before.forEach(([k, v]) => money().payments.set(k, v)) });
    expect(again.see('No answer yet for the last payment')).toBe(true);
    await again.press('Check the last payment');
    const bodies = sent('POST', /payments$/).map(c => c.body);
    expect(bodies[bodies.length - 1]).toEqual(kept); // same body, same clientRef
    expect(again.see('The payment was already received')).toBe(true);
    expect(money().payments.size).toBe(1);
    expect(await loadPending(pendingPaymentKey(fake.USER.id, LOAN))).toBeNull();
    await again.unmount();
  });

  test.each([
    ['500', 500, true], ['403', 403, true], ['429', 429, true], ['401', 401, true], ['400', 400, false], ['409', 409, false],
  ])('%s keeps the payment only when it may have been saved', async (_name, status, keeps) => {
    const app = await openSheet({ setup: () => fake.api().failNext.set('POST /mobile/loans/8/payments', [status, { error: 'No', code: status === 409 ? 'LOAN_NOT_COLLECTABLE' : status === 401 ? 'TOKEN_INVALID' : 'X' }]) });
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    expect(!!(await loadPending(pendingPaymentKey(fake.USER.id, LOAN)))).toBe(keeps);
    await app.unmount();
  });

  test('a second tap while the first is on its way sends nothing more; "I will check the payments first" lets the officer go on', async () => {
    const app = await openSheet();
    await count(app, { '100': '3', coins: '64' });
    const save = app.tree.root.findAll(n => n.props.title === 'Save ₹364' && typeof n.props.onPress === 'function').pop()!;
    money().loseAnswer = true;
    await act(() => {
      save.props.onPress();
      save.props.onPress();
    });
    expect(sent('POST', /payments$/)).toHaveLength(1);
    await app.press('I will check the payments first');
    expect(app.see('No answer yet')).toBe(false);
    expect(app.see('RCT-00000203')).toBe(true); // it had been saved: the receipt is in the list
    await app.unmount();
  });

  test('the answer for one loan comes after another was opened: the open loan stays on screen, and the first one is settled', async () => {
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    const first = pendingPaymentKey(fake.USER.id, 999);
    const kept = { amount: 182, mode: 'CASH', paidBy: 'SELF', denominations: { coins: 182 }, clientRef: 'first-loan-1' };
    await keepPending(first, kept);
    const here = { ...kept, amount: 364, clientRef: 'this-loan-1' };
    await keepPending(pendingPaymentKey(fake.USER.id, LOAN), here);
    await act(() => store.dispatch(collectRequests.fetchLoan(LOAN)));

    const real = globalThis.fetch;
    const loan = { ...store.getState().collect.loan!, loanId: 999, loanNo: 'LS0000000999' };
    (globalThis as any).fetch = async (url: string, init: any) =>
      /loans\/999\/payments$/.test(url) ? { ok: true, status: 200, text: async () => JSON.stringify({ receipt: {}, repeated: true, loan }) } : real(url, init);
    await act(() => store.dispatch(collectRequests.checkPayment(999)));
    (globalThis as any).fetch = real;

    expect(app.see('LS0000000008')).toBe(true);
    expect(app.see('LS0000000999')).toBe(false);
    expect(app.see('No answer yet for the last payment · ₹364 · Cash')).toBe(true); // this loan's own open payment still shows
    expect(await loadPending(first)).toBeNull();
    await app.unmount();
  });

  test('the kept payment cannot be read: no collecting, and "I will check the payments first" opens the loan again', async () => {
    const restore = breakStorage('pay.');
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    expect(app.see('Could not read the last save kept on this phone')).toBe(true);
    expect(app.see('Collect payment')).toBe(false);
    await app.press('Retry');
    expect(app.see('Could not read the last save kept on this phone')).toBe(true);
    await app.press('I will check the payments first');
    expect(app.see('LS0000000008')).toBe(true);
    expect(app.see('Collect payment')).toBe(true);
    restore();
    await app.unmount();
  });

  test('a payment the office took back meanwhile is not called saved; a reversed receipt shows its reason', async () => {
    const app = await openSheet();
    money().loseAnswer = true;
    await count(app, { '100': '3', coins: '64' });
    await app.press('Save ₹364');
    Object.assign([...money().payments.values()][0], { status: 'Reversed', reversalReason: 'Wrong amount entered' });
    await app.press('Check the last payment');
    expect(app.see('This payment was reversed')).toBe(true);
    expect(app.see('The office took this payment back')).toBe(true);
    expect(app.see('Payment saved')).toBe(false);
    await app.unmount();
  });

  test('the phone cannot keep the payment: nothing is sent', async () => {
    const app = await openSheet();
    await count(app, { '100': '3', coins: '64' });
    require('react-native-keychain').setGenericPassword.mockImplementationOnce(async () => false);
    await app.press('Save ₹364');
    expect(app.see('nothing was sent')).toBe(true);
    expect(sent('POST', /payments$/)).toHaveLength(0);
    await app.unmount();
  });

  test('the statement is fetched with the token and opened as a file', async () => {
    (globalThis as any).FileReader = class {
      result = '';
      onload?: () => void;
      readAsDataURL() {
        this.result = 'data:text/html;base64,PGh0bWw+';
        this.onload?.();
      }
    };
    const util = require('react-native-blob-util').default;
    const app = await launch(R.LOAN_ACCOUNT, { loanId: LOAN });
    await app.press('View the statement');
    expect(sent('GET', /\/statement$/)[0].auth).toMatch(/^Bearer /);
    expect(util.fs.writeFile).toHaveBeenLastCalledWith('/cache/loansetu-files/Statement-LS0000000008.html', 'PGh0bWw+', 'base64');
    expect(util.ios.previewDocument).toHaveBeenLastCalledWith('/cache/loansetu-files/Statement-LS0000000008.html');

    util.fs.writeFile.mockRejectedValueOnce(new Error('ENOSPC'));
    await app.press('View the statement');
    expect(app.see('This phone may be full')).toBe(true);
    await app.unmount();
  });
});

describe('cash in hand (64 to 66)', () => {
  const open = async (setup?: () => void) => {
    const app = await launch(R.CASH, undefined, { setup });
    return app;
  };
  const cashier = (app: App) => act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.title === 'Who took the cash?').pop()!.props.onSelect('6'));

  test('the branch refused the last one: who and why; a full deposit matches and waits for the branch', async () => {
    const app = await open();
    expect(app.see('Rajesh Tiwari refused ₹40')).toBe(true);
    expect(app.see('One ₹10 note is missing')).toBe(true);
    await app.press('Deposit cash');
    await count(app, { '500': '1' });
    expect(app.see('More than the ₹100 of your receipts')).toBe(true);
    await count(app, { '10': '10' });
    expect(app.see('₹100 · Matches')).toBe(true);
    await stuck(app, 'Deposit ₹100');
    await cashier(app);
    await app.press('Deposit ₹100');
    const { form } = sent('POST', /deposits$/)[0];
    expect(form).toEqual({ clientRef: expect.any(String), denominations: '{"10":10}', to: 'CASHIER', receivedBy: '6' });
    expect(app.see('Branch verifies')).toBe(true);
    expect(app.see('Deposit cash')).toBe(false); // nothing left in hand
    await app.unmount();
  });

  test('the kept deposit cannot be read: no new one until the officer has checked the deposits', async () => {
    const restore = breakStorage('deposit.');
    const app = await open();
    expect(app.see('Could not load the cash')).toBe(true);
    expect(app.see('Deposit cash')).toBe(false);
    await app.press('I will check the deposits first');
    expect(app.see('Deposit cash')).toBe(true);
    restore();
    await app.unmount();
  });

  test('less than all needs the reason; the bank needs slip number and photo', async () => {
    const app = await open();
    await app.press('Deposit cash');
    await count(app, { '10': '4' });
    await cashier(app);
    await stuck(app, 'Deposit ₹40');
    await app.type('5 to 200 letters', 'Kept change for tomorrow');
    await app.press('Bank', { exact: true });
    await app.type('3 to 40 letters or digits', 'SBI-675518');
    await stuck(app, 'Deposit ₹40');
    expect(app.see('Take a photo of the bank slip')).toBe(true);
    await app.press('Photo of the slip');
    await app.press('Take a photo');
    await app.press('Deposit ₹40');
    expect(sent('POST', /deposits$/)[0].form).toEqual(expect.objectContaining({ to: 'BANK', reference: 'SBI-675518', reason: 'Kept change for tomorrow', file: expect.anything() }));
    expect(app.see('₹60')).toBe(true);
    await app.unmount();
  });

  test('the answer is lost: the same deposit is sent again without the photo and comes back once', async () => {
    const app = await open();
    await app.press('Deposit cash');
    await count(app, { '10': '10' });
    await app.press('Bank', { exact: true });
    await app.type('3 to 40 letters or digits', 'SBI-1');
    await app.press('Photo of the slip');
    await app.press('Take a photo');
    money().loseAnswer = true;
    await app.press('Deposit ₹100');
    expect(app.see('No answer yet for the last deposit')).toBe(true);
    await app.press('Check the last deposit');
    const [first, second] = sent('POST', /deposits$/).map(c => c.form!);
    expect(second.clientRef).toBe(first.clientRef);
    expect(second.file).toBeUndefined();
    expect(app.see('already saved')).toBe(true);
    expect(money().deposits.size).toBe(1);
    await app.unmount();
  });

  test('it had not been saved: the form opens again with the counted notes and asks for the photo', async () => {
    const app = await open(() => fake.api().failNext.set('POST /mobile/deposits', 'network'));
    await app.press('Deposit cash');
    await count(app, { '10': '10' });
    await app.press('Bank', { exact: true });
    await app.type('3 to 40 letters or digits', 'SBI-1');
    await app.press('Photo of the slip');
    await app.press('Take a photo');
    await app.press('Deposit ₹100');
    await app.press('Check the last deposit');
    expect(app.see('It was not saved: take the photo of the slip again.')).toBe(true);
    expect(app.see('₹100 · Matches')).toBe(true);
    expect(await loadPending(pendingDepositKey(fake.USER.id))).toBeNull();
    await app.unmount();
  });

  test('more deposited than the receipts: ₹0, the reason, no Deposit button; above the limit is only a warning', async () => {
    const app = await open(() => Object.assign(money().cash, { cashInHand: -100 }));
    expect(app.see('You hold₹0')).toBe(true);
    expect(app.see('₹100 more deposited than your receipts')).toBe(true);
    expect(app.see('Deposit cash')).toBe(false);
    await app.unmount();
    const over = await open(() => Object.assign(money().cash, { cashInHand: 60000, overLimit: true }));
    expect(over.see('Above your cash limit')).toBe(true);
    expect(over.see('Deposit cash')).toBe(true);
    await over.unmount();
  });
});

