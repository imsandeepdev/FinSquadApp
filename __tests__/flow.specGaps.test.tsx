/**
 * Rules of the 75-API document in the steps that were mapped before it: Hindi consent, one customer per Aadhaar, a half-filled form
 * that comes back, who cannot join a group together, a member's checks, a declined loan, the password change and the signature pad.
 */
import ReactTestRenderer from 'react-test-renderer';
import Geolocation from '@react-native-community/geolocation';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { AppTextInput } from '../src/common/components';
import { isDrawn } from '../src/common/components/SignaturePad';
import { passwordProblem } from '../src/reduxSaga/Helper/auth/authHelper';
import { keepPending, loadPending } from '../src/reduxSaga/Config';
import { spotIfKnown } from '../src/common/utils/location';
import { activityTotals } from '../src/agent/screens/Income/IncomeAssessment/utils';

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
    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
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
    const again = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
    expect(again.tree.root.findAll(n => n.type === AppTextInput && n.props.title === 'Full name').pop()!.props.value).toBe('Meena Kumari');
    expect(again.see('Your unsaved entries are back')).toBe(true);
    await again.unmount();
  });
});

describe('income', () => {
  test('a saved assessment leaves no draft, also while its result is still on screen', async () => {
    const key = `draft.${fake.USER.id}.income.${ID}`;
    const app = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'income' });
    await act(() => hosts(app, p => typeof p.onChangeText === 'function' && p.value === '10,000').pop()!.props.onChangeText('9000'));
    await app.wait(1000);
    expect(await loadPending(key)).toBeTruthy();
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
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

test('the group shows its CGT log: each session held, when, who came and who held it (29 cgt.sessions)', async () => {
  const at = (day: number, h: number) => new Date(2026, 11, day, h, 0).toISOString();
  const session = (n: number, status: string, present: number) => ({
    id: n, sessionNo: n, status, startedAt: at(16 + n, 10), endedAt: at(16 + n, 11), topics: ['JLG', 'RATES'], present, total: 4, notes: null, conductedBy: 'Pinky Sharma', testLocation: false,
  });
  const app = await launch(R.GROUP, { groupId: 1 }, {
    stage: null,
    setup: () => {
      fake.seedGroup(fake.seedCenter().id, [], { cgtDone: 2, sessions: [session(1, 'Done', 4), session(2, 'Incomplete', 3)] });
    },
  });
  expect(app.see('CGT log')).toBe(true);
  expect(app.see('2 of 3 done')).toBe(true);
  expect(app.see('17/12/2026 · 10:00–11:00 · 60 min')).toBe(true);
  expect(app.see('4 of 4 present · 2 topics · Pinky Sharma')).toBe(true);
  expect(app.see('3 of 4 present')).toBe(true);
  expect(app.see('Incomplete')).toBe(true);
  await app.unmount();
});

test('CGT hidden on the panel (29 cgt.mode): no training row, no log, and the GRT does not wait for it', async () => {
  const held = { id: 1, sessionNo: 1, status: 'Done', startedAt: new Date(2026, 11, 17, 10).toISOString(), endedAt: new Date(2026, 11, 17, 11).toISOString(), topics: ['JLG'], present: 4, total: 4, notes: null, conductedBy: 'Pinky Sharma', testLocation: false };
  const setup = (cgtMode?: string) => () => { fake.seedGroup(fake.seedCenter().id, [], { cgtDone: 1, sessions: [held], ...(cgtMode ? { cgtMode } : {}) }); };
  const hidden = await launch(R.GROUP, { groupId: 1 }, { stage: null, setup: setup('HIDDEN') });
  expect(hidden.see('Joint-liability pledge')).toBe(true);
  expect(hidden.see('Training (CGT)')).toBe(false);
  expect(hidden.see('CGT log')).toBe(false);
  await hidden.unmount();

  const optional = await launch(R.GROUP, { groupId: 1 }, { stage: null, setup: setup('OPTIONAL') });
  expect(optional.see('Training (CGT) · optional')).toBe(true);
  expect(optional.see('CGT log')).toBe(true);
  await optional.unmount();

  // The GRT request waits for three sessions only where the training is required (a group that does not say is).
  const grtOptional = await launch(R.GRT_REQUEST, { groupId: 1 }, { stage: null, setup: setup('OPTIONAL') });
  expect(grtOptional.see('Finish CGT 2 first')).toBe(false);
  await grtOptional.unmount();
  const grtRequired = await launch(R.GRT_REQUEST, { groupId: 1 }, { stage: null, setup: setup() });
  expect(grtRequired.see('Finish CGT 2 first')).toBe(true);
  await grtRequired.unmount();

  const session = await launch(R.CGT_SESSION, { groupId: 1 }, { stage: null, setup: setup('HIDDEN') });
  expect(session.see('This branch does not hold the training')).toBe(true);
  await session.unmount();
});

test('no CGT held yet: no log', async () => {
  const app = await launch(R.GROUP, { groupId: 1 }, { stage: null, setup: () => { fake.seedGroup(fake.seedCenter().id); } });
  expect(app.see('CGT log')).toBe(false);
  await app.unmount();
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
  await app.type('At least 8 characters, letters and digits', 'Fresh@12345');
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

test('center: Navigate opens directions to its GPS place in the maps app; a test-build place says so; no place, no button', async () => {
  const { Linking } = require('react-native');
  const open = Linking.openURL as jest.Mock;
  const app = await launch(R.CENTER_DETAIL, { centerId: 1 }, { stage: null, setup: () => { fake.seedCenter({ latitude: 26.75664, longitude: 80.97269, testLocation: true }); } });
  open.mockClear();
  await app.press('Navigate', { exact: true });
  expect(open).toHaveBeenCalledWith('https://www.google.com/maps/dir/?api=1&destination=26.75664,80.97269&travelmode=driving');
  expect(app.see('saved by a test build')).toBe(true);
  await app.unmount();

  const none = await launch(R.CENTER_DETAIL, { centerId: 1 }, { stage: null, setup: () => { fake.seedCenter(); } });
  expect(none.see('Navigate')).toBe(false);
  await none.unmount();
});

describe('center flow against API 21 to 28', () => {
  test('list: every center shows its next meeting, a moved one in amber', async () => {
    const app = await launch(R.CENTERS, undefined, {
      stage: null,
      setup: () => {
        fake.seedCenter({ name: 'Rampur Mahila', nextMeeting: { date: '2026-12-30', time: '10:00', isToday: false } });
        fake.seedCenter({ name: 'Deoti Mahila', nextMeeting: { date: '2026-12-31', time: '11:00', isToday: false, movedFrom: '2026-12-25' } });
      },
    });
    expect(app.see('Next 30/12/2026 · 10:00')).toBe(true);
    expect(app.see('Next 31/12/2026 · 11:00 · moved')).toBe(true);
    await app.unmount();
  });

  test('detail: formed on, GPS accuracy, groups active and waiting, and today’s live meeting opens', async () => {
    const app = await launch(R.CENTER_DETAIL, { centerId: 1 }, {
      stage: null,
      setup: () => {
        const c = fake.seedCenter({ status: 'Active', formedOn: new Date(2026, 11, 20).toISOString(), latitude: 26.8, longitude: 80.9, gpsAccuracyM: 15, activeGroupCount: 1, nextMeeting: { date: '2026-12-23', time: '10:00', isToday: true } });
        fake.seedGroup(c.id, [], { status: 'Active' });
        fake.seedGroup(c.id, [], { name: 'Ganga Mahila' });
      },
    });
    expect(app.see('Active since 20/12/2026')).toBe(true);
    expect(app.see('GPS ±15 m')).toBe(true);
    expect(app.see('1 active · 1 waiting')).toBe(true);
    await app.press('Today’s meeting', { exact: true });
    app.expectRoute(R.CENTER_MEETING);
    await app.unmount();
  });

  test('detail: no GPS saved says so, and another day has no meeting button', async () => {
    const app = await launch(R.CENTER_DETAIL, { centerId: 1 }, { stage: null, setup: () => { fake.seedCenter({ status: 'Active' }); } });
    expect(app.see('No GPS saved')).toBe(true);
    expect(app.see('Today’s meeting')).toBe(false);
    await app.unmount();
  });

  test('form and create group from the Centers menu: no step bar; a taken name shows under the name', async () => {
    const form = await launch(R.CENTER_FORM, undefined, { stage: null, setup: () => { fake.seedCenter({ name: 'Rampur Mahila' }); } });
    expect(form.see('Step 4 of 10')).toBe(false);
    const name = form.tree.root.findAll(n => n.props.title === 'Center name' && n.props.onChangeText).pop()!;
    expect(form.tree.root.findAll(n => n.props.title === 'Landmark' && n.props.onChangeText).pop()!.props.maxLength).toBe(300);
    await ReactTestRenderer.act(async () => { name.props.onChangeText('Rampur Mahila'); });
    await form.type('e.g. Panchayat bhawan', 'Panchayat bhawan');
    await ReactTestRenderer.act(async () => {
      form.tree.root.findAll(n => n.props.title === 'Village *' && n.props.onSelect).pop()!.props.onSelect('8');
    });
    await form.press('Next: meeting');
    await form.press('Create center');
    expect(form.see('A center with this name already exists')).toBe(true);
    expect(form.tree.root.findAll(n => n.props.title === 'Center name' && n.props.errorMessage === 'A center with this name already exists').length).toBeGreaterThan(0);
    await form.unmount();

    const create = await launch(R.CREATE_GROUP, { centerId: 1 }, { stage: null, setup: () => { fake.seedCenter(); } });
    expect(create.see('Step 5 of 10')).toBe(false);
    await create.unmount();
  });
});

test('a made-up GPS: the real app says so and is refused; only a debug build marks it a test location', () => {
  const { placeFlags } = require('../src/common/utils/location');
  expect(placeFlags(false, false)).toEqual({});
  expect(placeFlags(false, true)).toEqual({}); // a real fix is never marked
  expect(placeFlags(true, false)).toEqual({ isMockLocation: true }); // release build
  expect(placeFlags(true, true)).toEqual({ testLocation: true }); // simulator, debug build
  expect(placeFlags(true)).toEqual({ isMockLocation: true }); // under jest the debug path is off
});
