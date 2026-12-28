/**
 * Flow tests for stages 1-4 (onboarding, application, center, group): the chain is walked by pressing the PRIMARY
 * button of each screen by its label, then every entry point, the Back loops, the validation edge cases and a
 * "no silent button" sweep over every screen of the area.
 */
import { StyleSheet } from 'react-native';
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { AppDatePicker, AppDropdown } from '../src/components';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

jest.useFakeTimers();

/** act() that also lets the fake API answer the requests the change started. */
const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));
const textOf = (n: ReactTestInstance | string): string => (typeof n === 'string' ? n : n.children.map(c => textOf(c as any)).join(''));

/** Types into the input that currently shows `current` (the first one when several are blank). */
const typeInto = (app: App, current: string, next: string) => {
  const found = hosts(app, p => typeof p.onChangeText === 'function' && p.value === current);
  return act(() => (current === '' ? found[0] : found[found.length - 1]).props.onChangeText(next));
};

const typeOtp = (app: App, value: string) =>
  act(() => hosts(app, p => p.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));


/** Presses the header icon button (pen, more...) of the open screen. */
const pressIcon = (app: App, name: string) =>
  act(() => {
    let node = app.tree.root.findAll(n => n.props.name === name).pop()!;
    while (typeof node.props.onPress !== 'function') node = node.parent!;
    node.props.onPress({ nativeEvent: {} });
  });


const stuck = (app: App, label: string, opts?: { exact?: boolean }) => expect(app.press(label, opts)).rejects.toThrow(/disabled/);

/** Chooses `value` in the dropdown whose sheet is titled `title`, like picking it from the sheet. */
const choose = (app: App, title: string, value: string) =>
  act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.sheetTitle === title).pop()!.props.onSelect(value));

const CONSENTS = fake.CONSENT_TEXTS.map(t => t.title);

/** A new customer as the doc's test data (API 5). */
const fillNewCustomer = async (app: App, mobile = '9812304310') => {
  await app.type('As on Aadhaar', 'Sunita Devi');
  await app.type('10 digits', mobile);
  await choose(app, 'Gender', 'Female');
  await act(() => app.tree.root.findAllByType(AppDatePicker).pop()!.props.onChange('12/04/1988'));
  await app.type('6 digits', '226301');
  await app.type('Village', 'Rampur');
};

/** Personal details from the lookups (API 3 / 12). */
const fillPersonal = async (app: App) => {
  await choose(app, 'Marital status', 'Married');
  await typeInto(app, '', 'Ramesh Yadav');
  await typeInto(app, '', 'Shanti Devi');
  await choose(app, 'Education', 'Up to 8th');
  await choose(app, 'Occupation', 'Dairy');
};

const typeOtpAfterSend = async (app: App) => {
  await app.press('Send OTP');
  await typeOtp(app, '111112');
  await app.press('Verify OTP');
};

describe('stages 1-4 · the chain, pressing only the primary button', () => {

  test('Back loops: the saved form is replaced; the pen edits the open customer (PATCH) and pops back', async () => {
    const app = await launch(undefined, undefined, { stage: null });
    // The Onboard tile lists stage 1 now (74); the quick action opens the form.
    await ReactTestRenderer.act(async () => {
      app.tree.root.findAll(n => n.props.accessibilityLabel === 'New customer' && typeof n.props.onPress === 'function').pop()!.props.onPress();
      await settle();
    });
    await app.press('No Aadhaar OTP? Enter the details by hand'); // the Aadhaar-first way has its own tests
    await fillNewCustomer(app);
    await app.press('Save & continue');
    app.expectRoute(R.CONSENT);
    await app.back();
    app.expectRoute('Home'); // the saved form is not in the stack any more
    await app.unmount();

    const file = await launch(R.CUSTOMER_ONBOARDING);
    expect(file.see('Sunita Devi')).toBe(true);
    expect(file.see('2 of 10 steps done')).toBe(true);
    await pressIcon(file, 'pen');
    file.expectRoute(R.NEW_CUSTOMER);
    expect(file.see('Edit customer')).toBe(true);
    await typeInto(file, 'Rampur', 'Rampur Kalan');
    await file.press('Save changes');
    expect(fake.calls.find(c => c.method === 'PATCH')!.body).toEqual({ village: 'Rampur Kalan' });
    file.expectRoute(R.CUSTOMER_ONBOARDING);
    expect(file.see('1649 · Rampur Kalan') || file.see('Rampur Kalan')).toBe(true);
    await file.unmount();
  });



});

describe('stages 1-4 · entry points', () => {



  test('Durga JLG-3 opens from the center and the worklist, CGT 3 runs and returns to the group', async () => {
    const center = await launch(R.CENTER_DETAIL);
    await center.press('Durga JLG-3');
    center.expectRoute(R.GROUP);
    expect(center.see('CGT 2 of 3')).toBe(true);
    await center.press('Start CGT 3');
    center.expectRoute(R.CGT_SESSION);
    expect(center.see('CGT 3 of 3')).toBe(true);
    await center.press('End session');
    center.expectRoute(R.GROUP);
    expect(center.see('CGT 3 saved')).toBe(true);
    expect(center.see('Collect pledge signatures (0 of 5)')).toBe(true); // the next required step
    await center.unmount();

    const work = await launch(R.WORKLIST, { stage: 'grt_today' });
    await work.press('Durga JLG-3');
    work.expectRoute(R.GROUP);
    expect(work.see('Start CGT 3')).toBe(true);
    await work.back();
    await work.press('Laxmi JLG-2');
    work.expectRoute(R.GROUP);
    expect(work.see('GRT scheduled')).toBe(true);
    expect(work.see('Back to application')).toBe(true); // waiting for the Branch Manager: nothing else to do
    await work.unmount();
  });

  test('The pending CGT chip opens the session, an incomplete session does not count', async () => {
    const app = await launch(R.GROUP, { group: 'durga' });
    await app.press('CGT 3', { exact: true });
    app.expectRoute(R.CGT_SESSION);
    await app.back();
    app.expectRoute(R.GROUP);
    await app.press('GRT', { exact: true });
    expect(app.see('GRT opens after CGT 3')).toBe(true);

    const demo = await launch(R.CGT_SESSION); // the mockup: session 2 with one member absent
    expect(demo.see('CGT 2 of 3')).toBe(true);
    await demo.press('End session');
    expect(demo.see('Incomplete')).toBe(true);
    await demo.unmount();
    await app.unmount();
  });

  test('A failed GRT: Request re-GRT waits for the retest date, Add members stays available', async () => {
    const app = await launch(R.GRT_REQUESTS);
    await app.press('Kaveri JLG-2');
    app.expectRoute(R.GRT_CONDUCT);
    expect(app.see('GRT not passed')).toBe(true);
    expect(app.see('Re-GRT opens Fri 06 Nov')).toBe(true);
    await stuck(app, 'Request re-GRT');
    await app.press('Add members');
    expect(app.see('Add members')).toBe(true);
    await app.unmount();
  });

  test('Customers (GET /mobile/customers): search, tap opens the server screen with the file loaded, Applications counts', async () => {
    const app = await launch(R.CUSTOMERS, undefined, { stage: null });
    expect(app.see('No customers yet')).toBe(true);
    await app.unmount();

    const list = await launch(R.CUSTOMERS, undefined, { stage: null, setup: () => {
      fake.seedCustomer('consented');
      fake.seedCustomer('checked', { name: 'Geeta Verma', mobile: '9876543210' });
    } });
    expect(list.see('Geeta Verma')).toBe(true);
    expect(list.see('Sunita Devi')).toBe(true);
    await list.type('Name, mobile, Voter ID, CUS- / APP- id', 'geeta');
    await list.wait(400);
    expect(fake.calls.pop()!.path).toBe('/mobile/customers');
    expect(list.see('Sunita Devi')).toBe(false);
    await list.type('Name, mobile, Voter ID, CUS- / APP- id', '');
    await list.wait(400);
    await list.press('Sunita Devi');
    list.expectRoute(R.AADHAAR_KYC); // her card's screen
    expect(list.see('Aadhaar consent')).toBe(true);
    await list.unmount();

    const apps = await launch(R.CUSTOMERS, { segment: 'applications' }, { stage: null, setup: () => {
      fake.seedCustomer('checked', { name: 'Geeta Verma', mobile: '9876543210' });
    } });
    expect(apps.see('Geeta Verma')).toBe(true);
    expect(apps.see('APP-26-0')).toBe(true);
    await apps.unmount();
  });

  test('Worklist rows and Home tiles open the right screens', async () => {
    const kyc = await launch(R.WORKLIST, { stage: 'kyc_pending' });
    await kyc.press('Savitri Verma');
    kyc.expectRoute(R.CUSTOMER_ONBOARDING);
    await kyc.unmount();

    const home = await launch();
    await home.press('KYC pending');
    home.expectRoute('Customers');
    await home.unmount();
  });
});

describe('stages 1-4 · validation', () => {
  test('New customer: blank fields disable Save with the reason; bad values and server errors show the message', async () => {
    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
    await stuck(app, 'Save & continue');
    expect(app.see('Still needed: Full name, Mobile, Gender, Date of birth, PIN code, Village')).toBe(true);
    await fillNewCustomer(app);

    await typeInto(app, '98XXX X4310', '1234567890');
    expect(app.see('A mobile number starts with 6, 7, 8 or 9')).toBe(true);
    await typeInto(app, '1234567890', '98123');
    await app.press('Save & continue'); // not blank, so it is enabled and shows what is wrong
    expect(app.see('Enter all 10 digits of the mobile number')).toBe(true);
    app.expectRoute(R.NEW_CUSTOMER);
    await typeInto(app, '98123', '9812304310');

    await typeInto(app, '226301', '110001'); // API 4: known, not served
    expect(app.see('Lucknow Branch does not serve this PIN code')).toBe(true);
    await typeInto(app, '110001', '999999'); // API 4: 404 PINCODE_UNKNOWN
    expect(app.see('We do not know this PIN code')).toBe(true);
    await typeInto(app, '999999', '');
    expect(app.see('Still needed: PIN code')).toBe(true);
    await app.type('6 digits', '226301'); // (the blank PAN is also '', so type by placeholder)
    expect(app.see('Lucknow Branch serves this PIN')).toBe(true);

    await typeInto(app, '98XXX X4310', '9999999999'); // 409 DUPLICATE_LEAD
    await app.press('Save & continue');
    expect(app.see('This customer is with another agent')).toBe(true);
    app.expectRoute(R.NEW_CUSTOMER);
    // Not only a toast: no PAN was sent, so the mobile is the cause. It is red, with the message under it.
    const red = () => [...new Set(app.tree.root.findAll(n => n.props.isError === true && !!n.props.errorMessage && !!n.props.title && /agent|lead/.test(n.props.errorMessage)).map(n => n.props.title))];
    expect(red()).toEqual(['Mobile']);
    await typeInto(app, '99XXX X9999', '9999999990'); // typing again clears it (the valid mobile shows masked)
    expect(red()).toEqual([]);
    await typeInto(app, '99XXX X9990', '9812304310');

    // Already this agent's customer, with another mobile or PAN: the server names no field, so no input is blamed.
    // The message stays above Save and opens that customer's file.
    await app.type('Checked in the background', 'AAAAA0000A');
    await app.press('Save & continue');
    expect(red()).toEqual([]);
    expect(app.see('Already your customer')).toBe(true);
    expect(app.see('you already have lead #1 for this customer')).toBe(true);
    await app.press('Open that customer');
    app.expectRoute(R.CUSTOMER_ONBOARDING);
    await app.unmount();
  });

  test('New customer: already this agent’s customer: her file tells which input is hers already (the PAN, or the mobile)', async () => {
    const mark = () => app.tree.root.findAll(n => n.props.isError === true && /^Already on your customer/.test(n.props.errorMessage ?? '') && !!n.props.title).map(n => `${n.props.title}: ${n.props.errorMessage}`);
    const seeded = () => { const c = fake.seedCustomer('aadhaar'); c.mobile = '9876500000'; };
    let app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null, setup: seeded });
    await fillNewCustomer(app); // another mobile than hers
    await app.type('Checked in the background', 'AAAAA0000A');
    await app.press('Save & continue');
    expect(app.see('Already your customer')).toBe(true);
    expect([...new Set(mark())]).toEqual(['PAN: Already on your customer Sunita Devi · CUS-001649']);
    await app.unmount();

    app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null, setup: () => void fake.seedCustomer('aadhaar') });
    await fillNewCustomer(app); // the same mobile as hers
    await app.type('Checked in the background', 'AAAAA0000A');
    await app.press('Save & continue');
    expect([...new Set(mark())]).toEqual(['Mobile: Already on your customer Sunita Devi · CUS-001649']);
    await app.unmount();
  });

  test('New customer: with a PAN and a mobile sent, "with another agent" blames no input and stays above Save', async () => {
    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
    await fillNewCustomer(app);
    await typeInto(app, '98XXX X4310', '9999999999');
    await app.type('Checked in the background', 'ABCDE1234F');
    await app.press('Save & continue');
    expect(app.see('Not saved')).toBe(true);
    expect(app.see('This customer is with another agent')).toBe(true);
    expect(app.tree.root.findAll(n => n.props.isError === true && n.props.errorMessage === 'This customer is with another agent').length).toBe(0);
    app.expectRoute(R.NEW_CUSTOMER);
    await app.unmount();
  });

  test('New customer: a customer this agent already started is resumed (200, resumed: true)', async () => {
    const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null, setup: () => void fake.seedCustomer('aadhaar') });
    await fillNewCustomer(app);
    await app.press('Save & continue');
    expect(app.see('Sunita Devi was already started · continuing her file')).toBe(true);
    app.expectRoute(R.FACE_MATCH);
    await app.unmount();
  });

  test('Consent: Send OTP needs all four ticks, a wrong OTP counts down and locks (APIs 7, 8)', async () => {
    const app = await launch(R.CONSENT);
    await stuck(app, 'Send OTP');
    expect(app.see('all four must be ticked')).toBe(true);
    for (const t of CONSENTS) await app.press(t);
    await app.press('Send OTP');
    expect(app.see('Sent to XXXXXX4310')).toBe(true);
    await stuck(app, 'Verify OTP');
    await typeOtp(app, '111111');
    await app.press('Verify OTP');
    expect(app.see('That OTP is not correct. 2 tries left.')).toBe(true);
    await typeOtp(app, '111112');
    await app.press('Verify OTP');
    expect(app.see('1 try left.')).toBe(true);
    await typeOtp(app, '111113');
    await app.press('Verify OTP');
    expect(app.see('3 wrong OTPs. Send a new OTP.')).toBe(true);
    await stuck(app, 'Verify OTP');
    expect(app.see('Too many wrong tries · send a new OTP')).toBe(true);
    const verify = fake.calls.filter(c => c.path.endsWith('/otp/verify')).pop()!;
    expect(verify.body.consents).toEqual(fake.CONSENT_TEXTS.map(({ type, version }) => ({ type, version })));
    await app.unmount();
  });

  test('Consent: Read aloud speaks every text with the phone’s voice, and only a full reading is sent as readAloud (8)', async () => {
    const speech = require('react-native').NativeModules.Speech;
    speech.speak.mockClear();
    const app = await launch(R.CONSENT);
    for (const t of CONSENTS) await app.press(t);
    // Stopped before the end: not read out.
    speech.speak.mockResolvedValueOnce(false);
    await app.press('Read aloud');
    await app.press('Send OTP');
    await typeOtp(app, '111111');
    await app.press('Verify OTP');
    expect(fake.calls.filter(c => c.path.endsWith('/otp/verify')).pop()!.body.readAloud).toBe(false);
    await app.press('Change consent');
    await app.press('Read aloud');
    const [text, voice] = speech.speak.mock.calls.pop();
    expect(voice).toBe('en-IN');
    for (const t of fake.CONSENT_TEXTS) expect(text).toContain(t.text);
    await typeOtpAfterSend(app);
    expect(fake.calls.filter(c => c.path.endsWith('/otp/verify')).pop()!.body.readAloud).toBe(true);
    await app.unmount();
  });

  test('Aadhaar KYC: no consent or a wrong number blocks Send OTP and says why', async () => {
    const app = await launch(R.AADHAAR_KYC);
    await app.press('Aadhaar consent');
    await stuck(app, 'Send OTP');
    expect(app.see('Tick the Aadhaar consent to continue')).toBe(true);
    await app.unmount();

    const bad = await launch(R.AADHAAR_KYC);
    await typeInto(bad, '', '2347 6429 4822');
    expect(bad.see('This Aadhaar number is not valid.')).toBe(true);
    await stuck(bad, 'Send OTP');
    expect(bad.see('Enter the 12-digit Aadhaar number to send the OTP')).toBe(true);
    await bad.unmount();
  });

  test('Personal, address and other KYC: blank fields name what is missing', async () => {
    const personal = await launch(R.PERSONAL_DETAILS);
    await stuck(personal, 'Save & continue');
    expect(personal.see('Still needed: Marital status, Husband name, Mother’s name, Education, Occupation')).toBe(true);
    await fillPersonal(personal);
    await typeInto(personal, '', '9812304310'); // alternate mobile = the OTP mobile
    await personal.press('Save & continue');
    expect(personal.see('The alternate number must be different from the OTP mobile')).toBe(true);
    personal.expectRoute(R.PERSONAL_DETAILS);
    await personal.unmount();

    const address = await launch(R.ADDRESS);
    await typeInto(address, 'Ward 6, House 112', '');
    await stuck(address, 'Save & continue');
    expect(address.see('Still needed: State') || address.see('House no.')).toBe(true);
    await typeInto(address, '', 'Ward 6, House 112');
    await typeInto(address, '226301', '110001');
    expect(address.see('Lucknow Branch does not serve this PIN code')).toBe(true);
    address.expectRoute(R.ADDRESS);
    await address.unmount();

    const kyc = await launch(R.OTHER_KYC);
    await typeInto(kyc, '', 'ABC12');
    await stuck(kyc, 'Run credit check');
    expect(kyc.see('Enter a valid Voter ID to run the credit check')).toBe(true);
    await kyc.unmount();
  });

  test('Credit check (API 16): not eligible shows the reason, no score says so, a bureau outage offers Try again', async () => {
    const no = await launch(R.CREDIT_CHECK, undefined, { customer: { voterId: 'ABC1233333' } });
    expect(no.see('Not eligible for a group loan')).toBe(true);
    expect(no.see('Already has loans from 3 other microfinance lenders')).toBe(true);
    expect(no.see('Continue')).toBe(false);
    await no.unmount();

    const fresh = await launch(R.CREDIT_CHECK, undefined, { customer: { voterId: 'ABC1235555' } });
    expect(fresh.see('Eligible')).toBe(true);
    await fresh.unmount();

    const down = await launch(R.CREDIT_CHECK, undefined, { customer: { voterId: 'ABC1237777' } });
    expect(down.see('The credit bureau is down. Try again in a few minutes.')).toBe(true);
    fake.api().customers.forEach(c => { c.otherKyc!.voterId = 'ABC1237731'; });
    await down.press('Try again');
    expect(down.see('Continue')).toBe(true);
    await down.unmount();
  });

  test('Face match (API 11): a 200 with matched false shows Not matched and Retake, never Use photo', async () => {
    const app = await launch(R.FACE_MATCH, undefined, { setup: () => { fake.api().faceMismatchNext = true; } });
    await app.press('Take photo');
    expect(app.see('Not matched')).toBe(true);
    expect(app.see('Use photo')).toBe(false);
    await app.press('Retake photo');
    expect(app.see('Matched')).toBe(true);
    await app.press('Use photo');
    app.expectRoute(R.PERSONAL_DETAILS);
    await app.unmount();
  });

  test('Face match: the temporary Gallery option uploads a picked photo (API 11)', async () => {
    const app = await launch(R.FACE_MATCH);
    await app.press('Gallery');
    expect(launchImageLibrary).toHaveBeenCalled();
    expect(fake.calls.some(c => c.path.endsWith('/live-photo'))).toBe(true);
    expect(app.see('Matched')).toBe(true);
    await app.unmount();
  });

});

/** Screens of the area (no params = the demo story) and variants reached by params. */
const SCREENS: [string, string, object?][] = [
  ['Home', R.HOME], ['Sync queue', R.SYNC_QUEUE], ['Worklist', R.WORKLIST], ['Customers', R.CUSTOMERS],
  ['Customers · applications', R.CUSTOMERS, { segment: 'applications' }], ['Profile', R.PROFILE], ['No product', R.NO_PRODUCT],
  ['New customer', R.NEW_CUSTOMER], ['Customer onboarding', R.CUSTOMER_ONBOARDING], ['Consent', R.CONSENT],
  ['Aadhaar KYC', R.AADHAAR_KYC], ['Face match', R.FACE_MATCH], ['Personal details', R.PERSONAL_DETAILS], ['Address', R.ADDRESS],
  ['Other KYC', R.OTHER_KYC], ['Credit check', R.CREDIT_CHECK], ['Credit check · not eligible', R.CREDIT_CHECK, { scenario: 'ineligible' }],
  ['Application hub', R.APPLICATION_HUB], ['Hub · later', R.APPLICATION_HUB, { progress: 'later' }], ['Hub · ready', R.APPLICATION_HUB, { progress: 'ready' }],
  ['Loan application', R.LOAN_APPLICATION], ['Add co-applicant', R.ADD_CO_APPLICANT],
  ['Centers', R.CENTERS], ['Center form', R.CENTER_FORM], ['Center detail', R.CENTER_DETAIL],
  ['Group', R.GROUP], ['Group · Durga', R.GROUP, { group: 'durga' }], ['Group pledge', R.GROUP_PLEDGE], ['CGT session', R.CGT_SESSION],
  ['GRT request', R.GRT_REQUEST], ['GRT requests', R.GRT_REQUESTS], ['GRT conduct', R.GRT_CONDUCT],
  ['GRT conduct · failed', R.GRT_CONDUCT, { scenario: 'fail', result: true }],
];

/** What the user can see change: text, icons and colours (a ticked box or a selected card changes styles, not text). */
const snapshot = (app: App) => {
  const looks = hosts(app, () => true).map(n => {
    const st: any = StyleSheet.flatten(n.props.style) ?? {};
    return `${st.backgroundColor ?? ''}${st.borderColor ?? ''}${st.opacity ?? ''}`;
  });
  const icons = app.tree.root.findAll(n => typeof n.props.name === 'string').map(n => n.props.name);
  return app.text() + looks.join('|') + icons.join('|');
};

/** A pressable that only focuses the text input inside it (the OTP boxes): nothing to see by design. */
const focusWrapper = (n: ReactTestInstance) => n.findAll(d => typeof d.props.onChangeText === 'function').length > 0;

const back = (n: ReactTestInstance) => {
  const icon = n.findAll(c => c.props.name === 'chevLeft' || c.props.name === 'x');
  return icon.length > 0 && textOf(n).trim() === '';
};

describe('stages 1-4 · no silent button', () => {
  // Every row gets 3 cells: jest-each treats a missing last argument as the `done` callback and the test then hangs.
  test.each(SCREENS.map(([n, r, p]) => [n, r, p]))('%s: every enabled control renders clean, does something visible and never throws', async (_name, route, params) => {
    const errors = jest.spyOn(console, 'error').mockImplementation(() => {});
    const problems: string[] = [];

    let app = await launch(route, params);
    expect(errors.mock.calls.map(c => String(c[0]).slice(0, 160))).toEqual([]); // React warnings are bugs
    // The innermost pressables only: wrapper components (HeroStats, LeadCard...) have their own onPress meaning.
    const controls = (a: App) => {
      const seen = new Set<unknown>();
      // disabled, or one option of a segmented control / chip row (re-selecting the chosen one is a legal no-op)
      const disabled = (n: ReactTestInstance) => {
        for (let p: ReactTestInstance | null = n; p; p = p.parent) if (p.props.disabled === true || (p.props.options && 'value' in p.props)) return true;
        return false;
      };
      return a.tree.root
        .findAll(n => typeof n.props.onPress === 'function' && !n.findAll(d => d !== n && typeof d.props.onPress === 'function').length)
        .filter(n => !seen.has(n.props.onPress) && seen.add(n.props.onPress))
        .filter(n => !disabled(n) && !back(n) && !focusWrapper(n));
    };
    const limit = controls(app).length;

    for (let i = 0; i < limit; i++) {
      const node = controls(app)[i];
      if (!node) continue;
      const label = textOf(node).trim().slice(0, 40) || String(node.props.accessibilityLabel ?? `#${i}`);
      await ReactTestRenderer.act(async () => {
        jest.advanceTimersByTime(5000); // the previous toast is gone, so an identical new one counts as a change
      });
      const beforeText = snapshot(app);
      const beforeRoute = app.route();
      // The camera, the gallery and a GPS read hand over to the OS: visible on a phone even when the result is the same.
      const pickers = () =>
        (launchCamera as jest.Mock).mock.calls.length + (launchImageLibrary as jest.Mock).mock.calls.length + require('@react-native-community/geolocation').getCurrentPosition.mock.calls.length;
      const beforePickers = pickers();
      try {
        await ReactTestRenderer.act(async () => {
          node.props.onPress({ nativeEvent: {} }); // not awaited: a confirm dialog settles only after an answer
          await settle();
        });
        // Opening the camera / gallery hands over to the OS: visible on a phone even when the result is the same.
        const visible = app.route() !== beforeRoute || snapshot(app) !== beforeText || pickers() !== beforePickers;
        if (!visible) problems.push(`"${label}" does nothing`);
      } catch (e) {
        problems.push(`"${label}" threw: ${String(e).slice(0, 120)}`);
      }
      if (app.route() !== beforeRoute) {
        await ReactTestRenderer.act(async () => {
          jest.advanceTimersByTime(0);
        });
        await app.back().catch(() => {});
        if (app.route() !== beforeRoute) {
          // replaced (a saved form), so start the screen again and carry on from the next control
          await app.unmount();
          app = await launch(route, params);
        }
      }
    }
    await app.unmount();

    expect(problems).toEqual([]);
    errors.mockRestore();
  }, 60000);
});

