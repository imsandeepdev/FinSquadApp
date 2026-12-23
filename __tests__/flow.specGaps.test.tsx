/**
 * Rules of the 75-API document in the steps that were mapped before it: Hindi consent, one customer per Aadhaar, a half-filled form
 * that comes back, who cannot join a group together, a member's checks, a declined loan, the password change and the signature pad.
 */
import ReactTestRenderer from 'react-test-renderer';
import Geolocation from '@react-native-community/geolocation';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { AppTextInput } from '../src/components';
import { isDrawn } from '../src/components/SignaturePad';
import { passwordProblem } from '../src/reduxSaga/Helper/auth/authHelper';
import { keepPending, loadPending } from '../src/reduxSaga/Config';
import { spotIfKnown } from '../src/utils/location';
import { activityTotals } from '../src/screens/Microfinance/Income/IncomeAssessment/utils';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));
const typeOtp = (app: App, value: string) => act(() => hosts(app, p => p.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
const lastCall = (method: string, path: RegExp) => [...fake.calls].reverse().find(c => c.method === method && path.test(c.path));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const ID = 1649;
const DRAFT = `draft.${fake.USER.id}.newCustomer`;

describe('onboarding', () => {
  test('Hindi consent: its own texts and versions; what was ticked in English does not count', async () => {
    const app = await launch(R.CONSENT);
    for (const t of fake.CONSENT_TEXTS) await app.press(t.title);
    await app.press('Hindi');
    const hindi = fake.consentTexts('hi');
    expect(app.see(hindi[0].title)).toBe(true);
    await stuck(app, 'Send OTP');
    for (const t of hindi) await app.press(t.title);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify');
    const body = lastCall('POST', /\/otp\/verify$/)!.body;
    expect(body.language).toBe('hi');
    expect(body.consents.map((c: any) => c.version).sort()).toEqual(hindi.map(t => t.version).sort());
    await app.unmount();
  });

  test('DUPLICATE_AADHAAR stops this file: no new OTP, only the way back to the customers', async () => {
    const app = await launch(R.AADHAAR_KYC, undefined, {
      setup: () => fake.api().failNext.set(`POST /mobile/customers/${ID}/aadhaar/verify`, [409, { error: 'This Aadhaar belongs to CUS-000001', code: 'DUPLICATE_AADHAAR' }]),
    });
    await act(() => hosts(app, p => typeof p.onChangeText === 'function' && p.maxLength !== 6).pop()!.props.onChangeText(fake.AADHAAR));
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    expect(app.see('Already a LoanSetu customer')).toBe(true);
    expect(app.see('This Aadhaar belongs to CUS-000001')).toBe(true);
    await expect(app.press('Verify OTP')).rejects.toThrow(/No pressable/);
    await app.press('Back to customers');
    app.expectRoute('Customers');
    await app.unmount();
  });

  test('a half-filled form is back after the app was closed, without the PAN; leaving the screen removes it', async () => {
    await keepPending(DRAFT, null);
    const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
    await app.type('As on Aadhaar', 'Meena Kumari');
    await app.type('10 digits', '9812300011');
    await act(() => app.tree.root.findAll(n => n.type === AppTextInput && n.props.title === 'PAN').pop()!.props.onChangeText('ABCPD1234K'));
    await app.wait(1000);
    const kept = await loadPending<any>(DRAFT);
    expect(kept).toEqual(expect.objectContaining({ name: 'Meena Kumari', mobile: '9812300011' }));
    expect(JSON.stringify(kept)).not.toContain('ABCPD1234K');
    await app.unmount();
    expect(await loadPending(DRAFT)).toBeNull();

    // The app was killed: nothing ran on leaving, so the entries are still there.
    await keepPending(DRAFT, kept);
    const again = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
    expect(again.tree.root.findAll(n => n.type === AppTextInput && n.props.title === 'Full name').pop()!.props.value).toBe('Meena Kumari');
    expect(again.see('Your unsaved entries are back')).toBe(true);
    await again.unmount();
  });
});

describe('income', () => {
  test('a saved assessment leaves no draft, also while its result is still on screen', async () => {
    const key = `draft.${fake.USER.id}.income.${ID}`;
    const app = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'income' });
    await app.press('Next: Expenses');
    await act(() => hosts(app, p => typeof p.onChangeText === 'function' && p.value === '10,000').pop()!.props.onChangeText('9000'));
    await app.wait(1000);
    expect(await loadPending(key)).toBeTruthy();
    await app.press('Next: Household');
    await app.press('Check eligibility');
    await app.wait(1000);
    expect(await loadPending(key)).toBeNull();
    await app.unmount();
  });
});

describe('group', () => {
  test('the answer is lost but she had joined: her tick no longer counts and she is not sent again', async () => {
    let kamla = 0;
    let rekha = 0;
    const app = await launch(R.GROUP, { groupId: 1, add: true }, {
      stage: null,
      setup: () => {
        kamla = fake.seedCustomer('applied', { name: 'Kamla Devi', mobile: '9812300001' }).id;
        rekha = fake.seedCustomer('applied', { name: 'Rekha Yadav', mobile: '9812300002' }).id;
        fake.seedGroup(fake.seedCenter().id);
        fake.api().failNext.set('POST /mobile/groups/1/members', [500, { error: 'Server error', code: 'SERVER' }]);
      },
    });
    await app.press('Kamla Devi');
    fake.api().groups.get(1)!.memberIds.push(kamla); // saved, then the connection broke
    await app.press('Add 1');
    expect(app.see('1 of 10')).toBe(true);
    await app.press('Rekha Yadav');
    await app.press('Add 1');
    expect(lastCall('POST', /\/members$/)!.body).toEqual({ customerIds: [rekha] });
    await app.unmount();
  });

  test('two of one household cannot be ticked together; who is not ready says why', async () => {
    let kamla = 0;
    let rekha = 0;
    const app = await launch(R.GROUP, { groupId: 1, add: true }, {
      stage: null,
      setup: () => {
        kamla = fake.seedCustomer('applied', { name: 'Kamla Devi', mobile: '9812300001' }).id;
        rekha = fake.seedCustomer('applied', { name: 'Rekha Yadav', mobile: '9812300002' }).id;
        fake.seedCustomer('captured', { name: 'Pushpa Devi', mobile: '9812300003' });
        fake.seedGroup(fake.seedCenter().id);
        fake.api().clashes.push([kamla, rekha]);
      },
    });
    expect(app.see('Fill the loan application first')).toBe(true);
    await app.press('Kamla Devi');
    expect(app.see('Same household')).toBe(true);
    await app.press('Rekha Yadav').catch(() => undefined);
    await app.press('Add 1');
    expect(lastCall('POST', /\/members$/)!.body).toEqual({ customerIds: [kamla] });
    await app.unmount();
  });

  test('a member row shows her own checks, and an open one leads to its screen', async () => {
    const app = await launch(R.GROUP, { groupId: 1 }, {
      stage: null,
      setup: () => {
        const id = fake.seedCustomer('applied', { name: 'Kamla Devi', mobile: '9812300001' }).id;
        fake.seedGroup(fake.seedCenter().id, [id]);
      },
    });
    await app.press('Kamla Devi');
    expect(app.see('Report older than 30 days')).toBe(true);
    await app.press('Open', { exact: true });
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });
});

test('a declined loan: the status says so and why', async () => {
  const app = await launch(R.APPLICATION_STATUS, undefined, {
    stage: 'grouped',
  });
  fake.api().customers.get(ID)!.declined = 'INSTALMENT_TOO_HIGH';
  await act(() => app.tree.root.findAll(n => typeof n.props.onRefresh === 'function').pop()!.props.onRefresh());
  expect(app.see('Instalment too high')).toBe(true);
  await app.unmount();
});

test('More > Change password: checked on the phone, a wrong current password shows on its field, then saved', async () => {
  expect(passwordProblem('short1', 'x')).toBeTruthy();
  expect(passwordProblem('onlyletters', 'x')).toBeTruthy();
  expect(passwordProblem('Same@12345', 'Same@12345')).toBeTruthy();
  expect(passwordProblem('Fresh@12345', 'x')).toBeNull();

  const app = await launch('MainApp', undefined, { stage: null });
  await app.press('More');
  await app.press('Change password');
  await app.type('At least 10 characters, letters and digits', 'Fresh@12345');
  await app.type('Current password', 'Wrong@12345');
  await app.press('Save password');
  expect(app.see('The current password is not correct')).toBe(true);
  await app.type('Current password', fake.AGENT.password);
  await app.press('Save password');
  expect(app.see('Password changed')).toBe(true);
  await app.unmount();
});

test('a dot is no signature; a stroke is', () => {
  expect(isDrawn('')).toBe(false);
  expect(isDrawn('M10.0 10.0 L10.5 10.2 L11.0 10.0 ')).toBe(false);
  expect(isDrawn('M10.0 10.0 L40.0 20.0 L80.0 12.0 ')).toBe(true);
});

test('a made-up place is sent as such, a real one without the mark', async () => {
  const at = (mocked: boolean) =>
    (Geolocation.getCurrentPosition as jest.Mock).mockImplementationOnce(ok => ok({ coords: { latitude: 26.1, longitude: 80.2, accuracy: 5 }, mocked }));
  at(true);
  expect(await spotIfKnown()).toEqual({ latitude: 26.1, longitude: 80.2, isMockLocation: true });
  at(false);
  expect(await spotIfKnown()).toEqual({ latitude: 26.1, longitude: 80.2 });
});

test('income of 6 active months counts half the year', () => {
  const activity = (months: string) => ({ id: 1, category: 'service' as const, details: { type: 'TAILOR', seasonality: '', place: '', years: '', workers: '', months }, values: { dailyEarnings: '500', workingDays: '20' } });
  expect(activityTotals(activity('') as any).gross).toBe(10000);
  expect(activityTotals(activity('6') as any).gross).toBe(5000);
});
