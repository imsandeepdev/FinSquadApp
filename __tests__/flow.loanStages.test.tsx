/**
 * Loan stages 2-6 against the fake agent API (APIs 17-39): the application hub follows the customer file, income (17, 18),
 * loan application (19, 20), center (21-26), group (27-35, the Branch Manager passes the GRT) and loan confirmation (36-39).
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { AppDatePicker, AppDropdown } from '../src/components';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const choose = (app: App, title: string, value: string) =>
  act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.sheetTitle === title).pop()!.props.onSelect(value));
const pickDate = (app: App, value: string) => act(() => app.tree.root.findAllByType(AppDatePicker).pop()!.props.onChange(value));
const typeOtp = (app: App, value: string) => act(() => hosts(app, p => p.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
const lastCall = (method: string, path: RegExp) => [...fake.calls].reverse().find(c => c.method === method && path.test(c.path));

/** Draws a stroke on the open signature pad and confirms (the pad's PNG comes from the jest svg shim). */
const sign = async (app: App) => {
  await act(() =>
    hosts(app, p => typeof p.onMoveShouldSetResponder === 'function').pop()!.props.onResponderGrant({
      nativeEvent: { locationX: 4, locationY: 5 },
      touchHistory: { touchBank: [], numberActiveTouches: 0, indexOfSingleActiveTouch: -1, mostRecentTimeStamp: 0 },
    }),
  );
  await app.press('Done', { exact: true });
};

describe('stage 2 · income assessment (17, 18)', () => {
  test('credit check -> hub -> income: the form saves lookup codes, the server result decides, the hub moves on', async () => {
    const app = await launch(R.CREDIT_CHECK);
    await app.press('Continue to application');
    app.expectRoute(R.APPLICATION_HUB);
    await app.press('Fill the loan application'); // the row is locked until income is saved
    expect(app.see('Locked · finish stage 2 (Income assessment) first')).toBe(true);

    await app.press('Assess household income');
    app.expectRoute(R.INCOME_ASSESSMENT);
    expect(lastCall('GET', /\/income$/)).toBeTruthy();
    await app.press('Next: Expenses');
    await app.press('Next: Household');
    await app.press('Check eligibility');

    const body = lastCall('PUT', /\/income$/)!.body;
    expect(body.activities[0]).toEqual(expect.objectContaining({ category: 'Agriculture', activityType: 'CROP_DAIRY', placeOfBusiness: 'FIELD', seasonality: 'SEASONAL_2' }));
    expect(body.activities[0].lines).toEqual(
      expect.arrayContaining([{ item: 'KHARIF_SALE', amount: 18000, period: 'SEASON', timesPerYear: 1 }, { item: 'MILK_LIVESTOCK', amount: 6000, period: 'MONTH' }]),
    );
    expect(body.householdExpenses).toEqual(expect.objectContaining({ FOOD: 5000, EDUCATION: 1500 }));
    expect(body.otherIncome).toEqual({ SPOUSE_EARNINGS: 9000, PENSION_SCHEMES: 1000 });

    expect(app.see('Eligible · assessment saved')).toBe(true);
    expect(app.see('₹37,000')).toBe(true); // the server's eligible amount
    await app.press('Continue to loan application');
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Eligible up to ₹37,000 · saved')).toBe(true);
    expect(app.see('Fill the loan application')).toBe(true);
    await app.unmount();
  });

  test('a refusal still saves (200): the card names the rule and the only way on is Re-check', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'incomeOverCap' });
    await app.press('Next: Expenses');
    await app.press('Next: Household');
    await app.press('Check eligibility');
    expect(fake.api().customers.values().next().value!.income.result.eligible).toBe(false);
    expect(app.see('Cannot be a microfinance loan')).toBe(true);
    expect(app.see('Assessment saved · not eligible')).toBe(true);
    expect(app.see('Continue to loan application')).toBe(false);
    await app.press('Re-check entries');
    expect(app.see('Next: Expenses')).toBe(true);
    await app.unmount();
  });

  test('a saved assessment pre-fills the form and opening without a passed credit check shows the server error', async () => {
    const saved = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'income' });
    await saved.press('Next: Expenses');
    expect(hosts(saved, p => typeof p.onChangeText === 'function' && p.value === '10,000')).toHaveLength(1); // spouse earnings from the saved assessment
    await saved.unmount();

    const early = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'kyc' });
    expect(early.see('Could not load the income assessment')).toBe(true);
    expect(early.see('Finish the earlier step first')).toBe(true);
    await early.unmount();
  });
});

describe('stage 3 · loan application (19, 20)', () => {
  test('schemes and limits come from 19; blockers are named; Save sends 20 and the hub opens the center step', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    expect(lastCall('GET', /\/application$/)).toBeTruthy();
    expect(app.see('Income Generation')).toBe(true);
    await app.press('Emergency'); // no loan-use block for this scheme
    await app.press('Next: People');
    await stuck(app, 'Next: Loan use');
    expect(app.see('Still needed: Co-applicant name, Co-applicant date of birth')).toBe(true);
    await app.type('Co-applicant name', 'Ramesh Yadav');
    await pickDate(app, '01/01/1985');
    await app.press('Next: Loan use');
    expect(app.see('Emergency needs no loan-use details.')).toBe(true);
    await app.press('Next: Review');
    await app.press('Save & continue');

    const body = lastCall('PUT', /\/application$/)!.body;
    expect(body).toEqual(expect.objectContaining({ productId: 3, amount: 30000, frequency: 'MONTHLY', coApplicant: expect.objectContaining({ name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '01/01/1985' }) }));
    expect(body.utilisation).toBeUndefined();
    app.expectRoute(R.APPLICATION_HUB);
    expect(app.see('Saved · Monthly instalment')).toBe(true);
    expect(app.see('Choose the village center')).toBe(true);
    await app.unmount();
  });

  test('a server field error opens the part with that field', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, {
      stage: 'applied',
      setup: () => fake.api().failNext.set('PUT /mobile/customers/1649/application', [400, { error: 'Choose a longer tenure', code: 'VALIDATION', fields: { tenureMonths: 'Choose a longer tenure' } }]),
    });
    for (const part of ['People', 'Loan use', 'Review']) await app.press(`Next: ${part}`);
    await app.press('Save & continue');
    app.expectRoute(R.LOAN_APPLICATION);
    expect(app.see('Choose the scheme and amount')).toBe(true); // back on part 1
    expect(app.see('Choose a longer tenure')).toBe(true);
    await app.unmount();
  });
});

describe('stages 4-6 · center, group, confirmation (21-38)', () => {
  test('create a center, choose it, form the group, pledge, CGT, GRT (BM passes), confirm the loan', async () => {
    const others: number[] = [];
    const app = await launch(R.APPLICATION_HUB, undefined, {
      stage: 'applied',
      setup: () => ['Kamla Devi', 'Rekha Yadav', 'Pushpa Devi'].forEach((name, i) => others.push(fake.seedCustomer('applied', { name, mobile: `981230000${i}` }).id)),
    });
    const sunita = [...fake.api().customers.values()].find(c => c.name === 'Sunita Devi')!.id;

    // 4 · center: new center (23) with the GPS fix, then choose it for her loan (26)
    await app.press('Choose the village center');
    app.expectRoute(R.CENTERS);
    expect(app.see('No centers yet')).toBe(true);
    await app.press('New center');
    app.expectRoute(R.CENTER_FORM);
    expect(app.see('GPS captured · ±8 m')).toBe(true);
    await app.type('e.g. Rampur Mahila', 'Jabrauli Mahila');
    await choose(app, 'Village', '8');
    await app.type('e.g. Panchayat bhawan', 'Panchayat bhawan');
    await app.press('Next: meeting');
    await app.press('Create center');
    expect(lastCall('POST', /\/centers$/)!.body).toEqual(expect.objectContaining({ villageId: 8, meetingFrequency: 'WEEKLY', latitude: 26.8512, gpsAccuracyM: 8, isMockLocation: false }));
    app.expectRoute(R.CENTER_DETAIL);
    expect(app.see('Choose this center for Sunita Devi')).toBe(true);
    await app.press('Choose for Sunita');
    expect(lastCall('PUT', /\/center$/)!.body).toEqual({ centerId: 1 });
    app.expectRoute(R.APPLICATION_HUB);

    // 5 · group: create (28) with members (31)
    await app.press('Join a group in the center');
    app.expectRoute(R.CENTER_DETAIL);
    await app.press('Create a group');
    await app.type('e.g. Durga Mahila', 'Durga Mahila');
    await app.press('Next: Members');
    for (const name of ['Kamla Devi', 'Rekha Yadav', 'Pushpa Devi']) await app.press(name);
    await app.press('Create group');
    expect(lastCall('POST', /\/members$/)!.body.customerIds.sort()).toEqual([sunita, ...others].sort());
    app.expectRoute(R.GROUP);

    // roles and the no-relatives tick (30)
    await choose(app, 'Leader', String(sunita));
    await choose(app, 'Secretary', String(others[0]));
    await app.press('No two members are close relatives');
    expect(lastCall('PATCH', /\/groups\/1$/)!.body).toEqual({ noRelativesAttested: true });

    // pledge (33): each member signs on the pad
    await app.press('Sign the pledge');
    app.expectRoute(R.GROUP_PLEDGE);
    for (let i = 0; i < 4; i++) {
      await app.press('Sign ·');
      await sign(app);
    }
    expect(lastCall('POST', /\/pledge$/)!.body.image).toMatch(/^data:image\/png;base64,/);
    expect(app.see('Every member signed')).toBe(true);
    await app.press('Back to the group');

    // three CGT sessions (34): at least 45 minutes each, with the GPS
    for (let n = 1; n <= 3; n++) {
      await app.press(`Start CGT ${n}`);
      app.expectRoute(R.CGT_SESSION);
      await stuck(app, 'Finish session');
      await app.wait(45 * 60 * 1000);
      await app.press('Finish session');
      app.expectRoute(R.GROUP);
    }
    expect(lastCall('POST', /\/cgt$/)!.body.attendance).toHaveLength(4);

    // GRT request (35), then the Branch Manager passes it on the web panel
    await app.press('Request GRT');
    await pickDate(app, '20/12/2026');
    await app.press('Send to Branch Manager');
    expect(lastCall('POST', /\/grt-request$/)!.body).toEqual({ proposedDate: '2026-12-20', proposedTime: '11:00' });
    expect(app.see('Branch Manager')).toBe(true);
    fake.passGrt(1);
    await app.press('Refresh');
    await app.press('Back to application');
    app.expectRoute(R.APPLICATION_HUB);

    // 6 · confirmation: KFS (36) -> consents -> OTP (37) -> both signatures -> confirm (38)
    await app.press('Confirm the loan');
    app.expectRoute(R.KFS);
    await app.press('Next: Consents');
    await stuck(app, 'Send OTP');
    for (const c of fake.LOAN_CONSENTS) await app.press(c.title);
    await app.press('Send OTP');
    expect(lastCall('POST', /\/confirmation\/otp$/)).toBeTruthy();
    await typeOtp(app, fake.OTP);
    await app.press('1 · Borrower');
    await sign(app);
    await app.press('2 · Co-applicant');
    await sign(app);
    await app.press('Confirm & send');
    const confirm = lastCall('POST', /\/confirmation$/)!.body;
    expect(confirm.consents).toHaveLength(fake.LOAN_CONSENTS.length);
    expect(confirm.signatures.borrower.image).toMatch(/^data:image\/png;base64,/);
    expect(confirm.signatures.coApplicant.mode).toBe('SIGN');
    await app.wait(0);
    app.expectRoute(R.APPLICATION_STATUS);
    expect(fake.api().customers.get(sunita)!.application!.status).toBe('Submitted');
    await app.unmount();
  }, 30000); // the whole of stages 4-6 in one walk

  test('a center that meets at another frequency is refused with the way out (26 FREQUENCY_MISMATCH)', async () => {
    const app = await launch(R.CENTER_DETAIL, { centerId: 1 }, { stage: 'applied', setup: () => fake.seedCenter({ meetingFrequency: 'MONTHLY' }) });
    await app.press('Choose for Sunita');
    expect(app.see('Meeting frequency does not match')).toBe(true);
    await app.press('Change the loan frequency');
    app.expectRoute(R.LOAN_APPLICATION);
    await app.unmount();
  });

  test('KFS not ready lists the blockers; a wrong OTP shows the tries left; decline OTHER needs a note (39)', async () => {
    const early = await launch(R.KFS, undefined, { stage: 'applied' });
    expect(early.see('Not ready to confirm yet')).toBe(true);
    await early.press('Choose the village center');
    early.expectRoute(R.CENTERS);
    await early.unmount();

    const app = await launch(R.KFS);
    await app.press('Next: Consents');
    for (const c of fake.LOAN_CONSENTS) await app.press(c.title);
    await app.press('Send OTP');
    await typeOtp(app, '000000');
    await app.press('1 · Borrower');
    await sign(app);
    await app.press('2 · Co-applicant');
    await sign(app);
    await app.press('Confirm & send');
    expect(app.see('The OTP is not correct · 2 tries left')).toBe(true);
    app.expectRoute(R.KFS);

    await app.press('Decline');
    await app.press('Other');
    await stuck(app, 'Decline loan');
    await app.type('5 to 300 letters', 'Moving to another village');
    await app.press('Decline loan');
    expect(lastCall('POST', /\/decline$/)!.body).toEqual({ reason: 'OTHER', note: 'Moving to another village' });
    expect(app.route()).toBe('Customers');
    await app.unmount();
  });
});
