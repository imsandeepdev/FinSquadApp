/**
 * Gaps found re-checking stage 1 (onboarding, APIs 1-16) and stage 2 (income, 17-18) against the server's OpenAPI:
 * codes the PDF does not list, a stored failed bureau call, server locks, PAN keep-saved, step redirects, read-only income.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { AppTextInput } from '../src/common/components';
import { store } from '../src/reduxSaga/Store';
import { onboardingRequests } from '../src/reduxSaga/Slice/onboarding/onboardingSlice';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));
const typeOtp = (app: App, value: string) => act(() => hosts(app, p => p.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
const lastCall = (method: string, path: RegExp) => [...fake.calls].reverse().find(c => c.method === method && path.test(c.path));
const input = (app: App, title: string) => app.tree.root.findAll(n => n.type === AppTextInput && n.props.title === title).pop()!;
const ID = 1649;

describe('stage 1 · onboarding gaps', () => {
  test('a stored failed bureau call (status Failed, no figures) runs again instead of crashing', async () => {
    const app = await launch(R.CUSTOMER_ONBOARDING, undefined, { stage: 'kyc' });
    // The server keeps the earlier outage as status Failed with only a message.
    fake.api().customers.get(ID)!.creditCheck = { status: 'Failed', message: 'The bureau did not answer.', checkedAt: '2026-12-13T09:51:20.180Z' };
    await act(() => store.dispatch(onboardingRequests.getCustomer(ID)));
    await app.press('Run credit check');
    app.expectRoute(R.CREDIT_CHECK);
    expect(app.see('Microfinance guardrails')).toBe(true);
    await app.unmount();
  });

  test('STEP_OUT_OF_ORDER on the credit check offers the step it names', async () => {
    const app = await launch(R.CREDIT_CHECK, undefined, { stage: 'address' });
    expect(app.see('Credit check did not run')).toBe(true);
    await app.press('Open that step');
    app.expectRoute(R.OTHER_KYC);
    await app.unmount();
  });

  test('ALREADY_VERIFIED (done on another phone) reads the file again and opens the next step', async () => {
    const app = await launch(R.CONSENT, undefined, {
      setup: () => fake.api().failNext.set(`POST /mobile/customers/${ID}/otp/send`, [400, { error: 'Already verified', code: 'ALREADY_VERIFIED' }]),
    });
    for (const t of fake.CONSENT_TEXTS) await app.press(t.title);
    fake.api().customers.get(ID)!.consentAt = '2026-12-13T09:51:20.180Z'; // the other phone finished it
    await app.press('Send OTP');
    expect(app.see('Already verified · moving on')).toBe(true);
    app.expectRoute(R.AADHAAR_KYC);
    await app.unmount();
  });

  test('a dead Aadhaar verification (VERIFICATION_NOT_FOUND) goes back to Send OTP', async () => {
    const app = await launch(R.AADHAAR_KYC, undefined, {
      setup: () => fake.api().failNext.set(`POST /mobile/customers/${ID}/aadhaar/verify`, [404, { error: 'This verification has expired.', code: 'VERIFICATION_NOT_FOUND' }]),
    });
    await app.type('XXXX XXXX XXXX', fake.AADHAAR).catch(async () => act(() => hosts(app, p => typeof p.onChangeText === 'function' && p.maxLength !== 6).pop()!.props.onChangeText(fake.AADHAAR)));
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    expect(app.see('This verification has expired. Send the OTP again.')).toBe(true);
    expect(app.see('Send OTP')).toBe(true);
    await app.unmount();
  });

  test('editing after Aadhaar: PIN and village are locked (changed on Address); after the credit check the PAN too', async () => {
    const aadhaar = await launch(R.NEW_CUSTOMER, { edit: true }, { stage: 'aadhaar' });
    expect(input(aadhaar, 'PIN code').props.locked).toBe(true);
    expect(input(aadhaar, 'Village / town').props.locked).toBe(true);
    expect(input(aadhaar, 'PAN').props.locked).toBeFalsy();
    expect(aadhaar.see('change the PIN and village on the Address screen')).toBe(true);
    await aadhaar.unmount();

    const checked = await launch(R.NEW_CUSTOMER, { edit: true }, { stage: 'checked' });
    expect(input(checked, 'PAN').props.locked).toBe(true);
    await checked.unmount();
  });

  test('Other KYC sends only what changed: nothing at all when both numbers are as saved', async () => {
    const app = await launch(R.OTHER_KYC, undefined, { stage: 'kyc' });
    await app.press('Run credit check');
    expect(lastCall('PUT', /\/kyc-ids$/)).toBeUndefined();
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });

  test('a customer card whose next screen is GROUP opens her center, where the groups are', async () => {
    const app = await launch(R.CUSTOMERS, undefined, { stage: 'centered' });
    await app.press('Sunita Devi');
    app.expectRoute(R.CENTER_DETAIL);
    await app.unmount();
  });

  test('an expired password (reason expired) says so on the password screen', async () => {
    const app = await launch('Login', undefined, {
      setup: () => fake.api().failNext.set('POST /mobile/auth/login', [200, { passwordChangeRequired: true, changeToken: 'chg-1', reason: 'expired' }]),
    });
    await app.type('Staff ID, for example EMP0019', fake.AGENT.staffId);
    await app.type('Password', fake.AGENT.password);
    await app.press('Log in');
    expect(app.see('Your password is 90 days old: choose a new one.')).toBe(true);
    await app.unmount();
  });
});

test('New customer reads the panel settings again: a PAN made hidden after the login is not asked', async () => {
  const app = await launch(R.CUSTOMERS);
  fake.api().fields.pan = 'hidden';
  await app.press('New', { exact: true });
  app.expectRoute(R.NEW_CUSTOMER);
  await app.press('No Aadhaar OTP? Enter the details by hand');
  expect(app.see('Full name')).toBe(true);
  expect(app.see('PAN')).toBe(false);
  await app.unmount();
});

test('the customer file reads the server once per visit, not again after every answer', async () => {
  const app = await launch(R.CUSTOMER_ONBOARDING, undefined, { stage: 'checked' });
  expect(fake.calls.filter(c => c.method === 'GET' && /\/customers\/\d+$/.test(c.path))).toHaveLength(1);
  await app.unmount();
});

describe('address after saving (25 Dec 2026)', () => {
  test('"Change address" on the customer screen saves with 13 and comes back, not on to the next step', async () => {
    const app = await launch(R.CUSTOMER_ONBOARDING, undefined, { stage: 'checked' });
    await app.press('Change address');
    app.expectRoute(R.ADDRESS);
    expect(app.see('Change address')).toBe(true);
    await act(() => input(app, 'House no. / ward').props.onChangeText('H-99'));
    await app.press('Save address');
    expect(lastCall('PUT', /\/address$/)!.body).toEqual(expect.objectContaining({ house: 'H-99' }));
    app.expectRoute(R.CUSTOMER_ONBOARDING);
    expect(app.see('H-99')).toBe(true);
    await app.unmount();
  });

  test('once the loan is with credit the card shows the server reason and no button; 409 ADDRESS_LOCKED stays on the form', async () => {
    const app = await launch(R.CUSTOMER_ONBOARDING, undefined, { stage: 'applied' });
    await app.press('Change address');
    fake.api().customers.get(ID)!.application!.status = 'Submitted';
    await app.press('Save address');
    app.expectRoute(R.ADDRESS);
    expect(app.see('The loan is with the credit team: the address can no longer change.')).toBe(true);
    await act(() => store.dispatch(onboardingRequests.getCustomer(ID)));
    await expect(app.press('Save address')).rejects.toThrow(/disabled/);
    await app.back();
    expect(app.see('Change address')).toBe(false);
    expect(app.see('The loan is with the credit team: the address can no longer change.')).toBe(true);
    await app.unmount();
  });
});

describe('stage 2 · income gaps', () => {
  test('before a passed credit check, 17 answers STEP_OUT_OF_ORDER and the gate opens the credit check', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'kyc' });
    await app.press('Open that step');
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });

  test('a VALIDATION field of 18 (activities.0.lines) opens that part with the message', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'eligible' }, {
      setup: () => fake.api().failNext.set(`PUT /mobile/customers/${ID}/income`, [400, { error: 'Enter at least one income line', code: 'VALIDATION', fields: { 'activities.0.lines': 'Enter at least one income line' } }]),
    });
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
    await app.press('Check eligibility');
    expect(app.see('Tell us how she earns')).toBe(true); // back on the activity part
    expect(app.see('Enter at least one income line')).toBe(true);
    await app.unmount();
  });

  test('the result lists the eligible amount per scheme; a submitted application makes the income read-only', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'eligible' });
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
    await app.press('Check eligibility');
    expect(app.see('Income Generation · up to 24 mo')).toBe(true);
    expect(app.see('Emergency · up to 12 mo')).toBe(true);
    // The application went to credit (e.g. on another phone): 18 would answer APPLICATION_SUBMITTED.
    fake.api().customers.get(ID)!.application!.status = 'Submitted';
    await act(() => store.dispatch(onboardingRequests.getCustomer(ID)));
    await app.press('Expenses', { exact: true }); // the part stepper
    expect(app.see('Application already submitted · the income can no longer change')).toBe(true);
    await expect(app.press('Check eligibility')).rejects.toThrow(/disabled/);
    await app.unmount();
  });
});
