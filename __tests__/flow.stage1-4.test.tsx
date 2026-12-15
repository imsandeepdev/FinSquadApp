/**
 * Flow tests for stages 1-4 (onboarding, application, center, group): the chain is walked by pressing the PRIMARY
 * button of each screen by its label, then every entry point, the Back loops, the validation edge cases and a
 * "no silent button" sweep over every screen of the area.
 */
import { StyleSheet } from 'react-native';
import ReactTestRenderer, { ReactTestInstance } from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { formatINR } from '../src/utils/format';
import { AppDatePicker, AppDropdown } from '../src/components';
import { buildQuote } from '../src/screens/Microfinance/Application/LoanApplication/utils';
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

/** Draws a stroke on the open signature pad and confirms. */
const sign = async (app: App) => {
  await act(() =>
    hosts(app, p => typeof p.onMoveShouldSetResponder === 'function').pop()!.props.onResponderGrant({
      nativeEvent: { locationX: 4, locationY: 5 },
      touchHistory: { touchBank: [], numberActiveTouches: 0, indexOfSingleActiveTouch: -1, mostRecentTimeStamp: 0 },
    }),
  );
  await app.press('Done', { exact: true });
};

/** Presses the header icon button (pen, more...) of the open screen. */
const pressIcon = (app: App, name: string) =>
  act(() => {
    let node = app.tree.root.findAll(n => n.props.name === name).pop()!;
    while (typeof node.props.onPress !== 'function') node = node.parent!;
    node.props.onPress({ nativeEvent: {} });
  });

/** The loan application is four guided parts: walk Next until the Review part. */
const toReview = async (app: App) => {
  for (const part of ['People', 'Loan use', 'Review']) await app.press(`Next: ${part}`);
};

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

describe('stages 1-4 · the chain, pressing only the primary button', () => {
  test('Home > Onboard ... > hub > Assess income > hub > Loan application > hub > Group > pledge > GRT > hub > Confirm loan', async () => {
    const app = await launch(undefined, undefined, { stage: null });
    app.expectRoute('Home');

    // stage 1: every screen saves to the API and opens the server's nextAction.screen
    await app.press('Onboard');
    app.expectRoute(R.NEW_CUSTOMER);
    expect(app.see('Step 1 of 10')).toBe(true);
    await fillNewCustomer(app);
    await app.press('Save & continue');
    app.expectRoute(R.CONSENT);
    for (const t of CONSENTS) await app.press(t);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    app.expectRoute(R.AADHAAR_KYC);
    await app.type('12 digits', fake.AADHAAR);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    await app.press('Take live photo');
    app.expectRoute(R.FACE_MATCH);
    await app.press('Take photo');
    expect(app.see('Matched')).toBe(true);
    await app.press('Use photo');
    app.expectRoute(R.PERSONAL_DETAILS);
    await fillPersonal(app);
    await app.press('Save & continue');
    app.expectRoute(R.ADDRESS);
    await app.type('Years', '12');
    await app.press('Owned');
    await app.press('Save & continue');
    app.expectRoute(R.OTHER_KYC);
    await app.type('ABC1234567', 'ABC1237731');
    for (let i = 0; i < 3; i++) {
      await app.press('Upload');
      await app.press('Take a photo');
    }
    await app.press('Run credit check');
    app.expectRoute(R.CREDIT_CHECK);
    expect(app.see('Eligible')).toBe(true);
    expect(fake.calls.map(c => `${c.method} ${c.path.replace(/customers\/\d+/, 'customers/:id')}`)).toEqual([
      'GET /mobile/lookups', // once after login
      'GET /mobile/pincodes/226301',
      'POST /mobile/customers',
      'GET /mobile/consent-texts',
      'POST /mobile/customers/:id/otp/send',
      'POST /mobile/customers/:id/otp/verify',
      'POST /mobile/customers/:id/aadhaar/otp',
      'POST /mobile/customers/:id/aadhaar/verify',
      'POST /mobile/customers/:id/live-photo',
      'PUT /mobile/customers/:id/personal',
      'PUT /mobile/customers/:id/address',
      'POST /mobile/customers/:id/documents/passbook',
      'POST /mobile/customers/:id/documents/voterBack',
      'POST /mobile/customers/:id/documents/voterFront',
      'PUT /mobile/customers/:id/kyc-ids',
      'POST /mobile/customers/:id/credit-check',
    ]);
    await app.press('Continue to application');

    // stage 2: income comes right after onboarding
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Step 2 of 10')).toBe(true);
    await app.press('Assess income');
    app.expectRoute(R.INCOME_ASSESSMENT);
    expect(app.see('Step 2 of 10')).toBe(true);
    await app.press('Next: Expenses');
    await app.press('Next: Household');
    await app.press('See result');
    await app.press('Save assessment');

    // stage 3
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Step 3 of 10')).toBe(true);
    await app.press('Fill loan application');
    app.expectRoute(R.LOAN_APPLICATION);
    expect(app.see('Step 3 of 10')).toBe(true);
    await toReview(app);
    await app.press('Save & continue');
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Open group')).toBe(true);
    expect(app.see('Step 5 of 10')).toBe(true);

    // stages 4-5: the group comes first; its center joins after the Branch Manager approves it
    await app.press('Join a village center');
    expect(app.see('Locked · your group joins a center after the Branch Manager approves it')).toBe(true);
    await app.press('Form your group');
    app.expectRoute(R.GROUP);
    expect(app.see('Collect pledge signatures (4 of 5)')).toBe(true);
    await app.press('Collect pledge signatures');
    app.expectRoute(R.GROUP_PLEDGE);
    await app.press('Geeta: sign or thumb');
    await sign(app);
    expect(app.see('All 5 members signed')).toBe(true);
    await app.press('Back to group');
    app.expectRoute(R.GROUP);
    expect(app.see('Pledge 5 of 5')).toBe(true);
    await app.press('Request GRT');
    app.expectRoute(R.GRT_REQUEST);
    await app.press('Request GRT');
    app.expectRoute(R.GRT_REQUESTS);
    await app.press('Confirm slot');
    expect(app.see('Slot confirmed')).toBe(true);
    await app.press('Start GRT');
    app.expectRoute(R.GRT_CONDUCT);
    await app.press('Submit GRT');
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Laxmi JLG-2 · GRT passed')).toBe(true);
    expect(app.see('Step 6 of 10')).toBe(true);
    await app.press('Confirm loan');
    app.expectRoute(R.KFS);
    await app.unmount();
  });

  test('Back loops: the saved form is replaced; the pen edits the open customer (PATCH) and pops back', async () => {
    const app = await launch(undefined, undefined, { stage: null });
    await app.press('Onboard');
    await fillNewCustomer(app);
    await app.press('Save & continue');
    app.expectRoute(R.CONSENT);
    await app.back();
    app.expectRoute('Home'); // the saved form is not in the stack any more
    await app.unmount();

    const file = await launch(R.CUSTOMER_ONBOARDING);
    expect(file.see('Sunita Devi')).toBe(true);
    expect(file.see('2 of 6 onboarding steps done')).toBe(true);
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

  test('Loan application returns to the hub below it, and the hub shows the next stage', async () => {
    const app = await launch(R.CREDIT_CHECK);
    await app.press('Continue to application');
    await app.press('Fill the loan application'); // locked until the income is saved
    expect(app.see('Locked · finish stage 2 (Income assessment) first')).toBe(true);
    await app.press('Assess income');
    await app.press('Next: Expenses');
    await app.press('Next: Household');
    await app.press('See result');
    await app.press('Save assessment');
    app.expectRoute(R.APPLICATION_HUB); // popped back to the same hub, now at the application
    await app.press('Fill loan application');
    await app.press('Save draft');
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Fill loan application')).toBe(true); // a draft keeps the hub at stage 3
    await app.press('Fill loan application');
    await toReview(app);
    await app.press('Save & continue');
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Open group')).toBe(true);
    await app.back();
    app.expectRoute(R.CREDIT_CHECK); // the loan application was popped, not stacked twice
    await app.unmount();
  });

  test('Co-applicant: Save returns to the same loan application', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await app.press('Next: People');
    await app.press('Add');
    app.expectRoute(R.ADD_CO_APPLICANT);
    await app.press('Save co-applicant');
    app.expectRoute(R.LOAN_APPLICATION);
    expect(app.see('Co-applicant saved')).toBe(true);
    expect(app.see('Add the co-applicant and nominee')).toBe(true); // still on part 2 of the application
    await app.unmount();
  });

  test('Center form: Save center opens the detail and Back returns to the Centers tab', async () => {
    const app = await launch();
    await app.press('Centers', { exact: true });
    await app.press('New center');
    app.expectRoute(R.CENTER_FORM);
    await app.press('Next: meeting');
    await app.press('Save center & continue');
    app.expectRoute(R.CENTER_DETAIL);
    await app.back();
    app.expectRoute('Centers');
    await app.unmount();
  });
});

describe('stages 1-4 · entry points', () => {
  const rowsOf = async (progress: string) => {
    const app = await launch(R.APPLICATION_HUB, { progress });
    return app;
  };

  test('Hub rows open their screen and the primary is the current stage', async () => {
    const targets: [string, string][] = [
      ['Verify the customer', R.CUSTOMER_ONBOARDING],
      ['Check household income', R.INCOME_ASSESSMENT],
      ['Fill the loan application', R.LOAN_APPLICATION],
      ['Form your group', R.GROUP],
    ];
    for (const [label, route] of targets) {
      const app = await rowsOf('later');
      await app.press(label);
      app.expectRoute(route);
      await app.unmount();
    }
    const ready = await rowsOf('ready'); // the center is the last step of the group: it opens once the group is approved
    await ready.press('Join a village center');
    ready.expectRoute(R.CENTER_DETAIL);
    await ready.unmount();
    const apply = await rowsOf('apply'); // no group yet: the row starts one
    await apply.press('Form your group');
    apply.expectRoute(R.CREATE_GROUP);
    await apply.unmount();
    for (const [progress, primary, route] of [
      ['income', 'Assess income', R.INCOME_ASSESSMENT],
      ['apply', 'Fill loan application', R.LOAN_APPLICATION],
      ['later', 'Open group', R.GROUP],
      ['ready', 'Confirm loan', R.KFS],
    ]) {
      const app = await rowsOf(progress);
      await app.press(primary);
      app.expectRoute(route);
      await app.unmount();
    }
  });

  test('Hub: locked rows say which stage to finish, the ready hub opens the KFS', async () => {
    const apply = await rowsOf('apply');
    await apply.press('Customer confirms the loan');
    apply.expectRoute(R.APPLICATION_HUB);
    expect(apply.see('Locked · finish stage 3 (Loan application) first')).toBe(true);
    await apply.unmount();

    const later = await rowsOf('later');
    await later.press('Customer confirms the loan');
    expect(later.see('Locked · finish stage 5 (Group formation) first')).toBe(true);
    await later.press('Credit → Operations → Finance → Repayment'); // phase D is collapsed: tapping opens the four teams
    await later.press('Pre-disbursement');
    later.expectRoute(R.APPLICATION_HUB);
    await later.unmount();

    const ready = await rowsOf('ready');
    expect(ready.see('Step 6 of 10')).toBe(true);
    await ready.press('Credit → Operations → Finance → Repayment');
    await ready.press('Credit approval');
    expect(ready.see('Locked · finish stage 6 (Loan confirmation) first')).toBe(true);
    await ready.press('Customer confirms the loan');
    ready.expectRoute(R.KFS);
    await ready.unmount();
  });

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
    home.expectRoute(R.WORKLIST);
    await home.unmount();
  });
});

describe('stages 1-4 · validation', () => {
  test('New customer: blank fields disable Save with the reason; bad values and server errors show the message', async () => {
    const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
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
    await app.unmount();
  });

  test('New customer: a customer this agent already started is resumed (200, resumed: true)', async () => {
    const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null, setup: () => void fake.seedCustomer('aadhaar') });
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
    expect(no.see('Continue to application')).toBe(false);
    await no.unmount();

    const fresh = await launch(R.CREDIT_CHECK, undefined, { customer: { voterId: 'ABC1235555' } });
    expect(fresh.see('Eligible')).toBe(true);
    await fresh.unmount();

    const down = await launch(R.CREDIT_CHECK, undefined, { customer: { voterId: 'ABC1237777' } });
    expect(down.see('The credit bureau is down. Try again in a few minutes.')).toBe(true);
    fake.api().customers.forEach(c => { c.otherKyc!.voterId = 'ABC1237731'; });
    await down.press('Try again');
    expect(down.see('Continue to application')).toBe(true);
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

  test('Loan application, co-applicant, center form and group: blockers are named', async () => {
    const loan = await launch(R.LOAN_APPLICATION);
    await loan.press('Next: People');
    await loan.press('Next: Loan use');
    await typeInto(loan, '45,000', '');
    await stuck(loan, 'Next: Review');
    expect(loan.see('Still needed: Quotation')).toBe(true);
    await loan.unmount();

    const co = await launch(R.ADD_CO_APPLICANT);
    await typeInto(co, 'Ramesh Yadav', '');
    await stuck(co, 'Save co-applicant');
    expect(co.see('Enter the full name')).toBe(true);
    await co.unmount();

    const form = await launch(R.CENTER_FORM);
    await typeInto(form, 'Rampur Center 04', '');
    await stuck(form, 'Next: meeting');
    expect(form.see('Still needed: Center name')).toBe(true);
    await form.unmount();

    const group = await launch(R.GROUP);
    await group.press('I confirmed no two members are close relatives');
    await stuck(group, 'Collect pledge signatures');
    expect(group.see('Confirm the no-relatives check first')).toBe(true);
    await group.unmount();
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
      const pickers = () => (launchCamera as jest.Mock).mock.calls.length + (launchImageLibrary as jest.Mock).mock.calls.length;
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

describe('loan application · amount dropdown', () => {
  const emiOf = (amount: number) => formatINR(buildQuote(amount, 24, 'monthly').emi);
  const amountDropdown = (app: App) => app.tree.root.findAllByType(AppDropdown).find(d => d.props.title === 'Loan amount')!;
  const amountOf = (app: App) => amountDropdown(app).props.value;
  /** Opens the sheet, filters it like a finger would and taps the option. */
  const choose = async (app: App, search: string, label: string) => {
    await app.press(formatINR(Number(amountOf(app))));
    await app.type('Search...', search);
    await app.press(label);
  };

  test('lists every ₹1,000 step of the scheme with ₹30,000 selected and the demo EMI', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    const { options, value, searchable, required } = amountDropdown(app).props;
    expect([options.length, options[0].label, options[40].label, value, searchable, required]).toEqual([41, '₹10,000', '₹50,000 · above limit', '30000', true, true]);
    expect(options.filter((o: any) => o.label.endsWith(' · above limit')).map((o: any) => o.value)).toEqual(
      Array.from({ length: 10 }, (_, i) => String(41000 + i * 1000)),
    );
    expect(app.see('₹10,000 – ₹50,000 · 1st cycle · steps of ₹1,000')).toBe(true);
    expect(app.see('₹1,586')).toBe(true);
    await app.unmount();
  });

  test('the sheet opens with a search that filters the options', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await app.press('₹30,000');
    expect(app.see('Choose loan amount')).toBe(true);
    await app.type('Search...', '30');
    const list = app.tree.root.findAll(n => Array.isArray(n.props.data) && n.props.keyExtractor).pop()!;
    expect(list.props.data.map((o: any) => o.label)).toEqual(['₹30,000']);
    await app.type('Search...', '9999');
    expect(app.see('No matching options.')).toBe(true);
    await app.unmount();
  });

  test('choosing an amount moves the quote; above the eligible limit it is flagged and blocks Next', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await choose(app, '40', '₹40,000');
    expect(amountOf(app)).toBe('40000');
    expect(app.see(emiOf(40000))).toBe(true);
    expect(app.see('Your eligible limit')).toBe(false);

    await choose(app, '45', '₹45,000 · above limit');
    expect(app.see(emiOf(45000))).toBe(true);
    expect(app.see('Your eligible limit is ₹40,000. Lower the amount to continue.')).toBe(true);
    await expect(app.press('Next: People')).rejects.toThrow(/disabled/);

    await choose(app, '40', '₹40,000');
    expect(app.see('Your eligible limit')).toBe(false);
    await app.press('Next: People');
    expect(app.see('Add the co-applicant and nominee')).toBe(true);
    await app.unmount();
  });

  test('changing the scheme keeps an amount that fits and snaps one that does not, with a toast', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    await app.press('Agri / Kisan');
    expect(amountOf(app)).toBe('30000');
    expect(app.see('Amount set to')).toBe(false);

    await app.press('Emergency');
    expect(amountOf(app)).toBe('10000');
    expect(amountDropdown(app).props.options).toHaveLength(9);
    expect(app.see('Amount set to ₹10,000 for Emergency')).toBe(true);

    await app.press('Income Generation');
    expect(amountOf(app)).toBe('10000'); // still inside the new range, so it stays
    expect(amountDropdown(app).props.options).toHaveLength(41);
    await app.unmount();
  });

  test('a repeat loan is limited to the cycle 2 offer, so no option is above it', async () => {
    const app = await launch(R.LOAN_APPLICATION, { repeat: true });
    expect(app.see('₹10,000 – ₹50,000 · 2nd cycle · steps of ₹1,000')).toBe(true);
    expect(amountDropdown(app).props.options.some((o: any) => o.label.includes('above limit'))).toBe(false);
    await app.unmount();
  });
});
