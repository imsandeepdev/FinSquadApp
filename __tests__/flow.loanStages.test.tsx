/**
 * Loan stages 2-6 against the fake agent API (APIs 17-39): the application hub follows the customer file, income (17, 18),
 * loan application (19, 20), center (21-26), group (27-35, the Branch Manager passes the GRT) and loan confirmation (36-39).
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle, sign } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';
import { AppDatePicker, AppDropdown } from '../src/components';
import { loanRequests } from '../src/reduxSaga/Slice/loan/loanSlice';
import { onboardingRequests } from '../src/reduxSaga/Slice/onboarding/onboardingSlice';
import { store } from '../src/reduxSaga/Store';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const hosts = (app: App, pred: (props: any) => boolean) => app.tree.root.findAll(n => typeof n.type === 'string' && pred(n.props));
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const choose = (app: App, title: string, value: string) =>
  act(() => app.tree.root.findAll(n => n.type === AppDropdown && (n.props.sheetTitle === title || n.props.title === title)).pop()!.props.onSelect(value));
const money = (app: App, key: string, value: string) =>
  act(() => app.tree.root.findAll(n => n.props.line?.key === key && typeof n.props.onChange === 'function').pop()!.props.onChange(key, value));
const pickDate = (app: App, value: string) => act(() => app.tree.root.findAllByType(AppDatePicker).pop()!.props.onChange(value));
const typeOtp = (app: App, value: string) => act(() => hosts(app, p => p.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
/** The first customer of a fresh fake server. */
const ID = 1649;
const lastCall = (method: string, path: RegExp) => [...fake.calls].reverse().find(c => c.method === method && path.test(c.path));

describe('stage 2 · income assessment (17, 18)', () => {
  test('credit check -> income: a new customer starts blank, and Next names what is missing', async () => {
    const hub = await launch(R.APPLICATION_HUB);
    await hub.press('Fill the loan application'); // the row is locked until income is saved
    expect(hub.see('Locked · finish stage 2 (Income assessment) first')).toBe(true);
    await hub.unmount();

    const app = await launch(R.CREDIT_CHECK);
    await app.press('Continue', { exact: true });
    app.expectRoute(R.INCOME_ASSESSMENT);
    await app.press('Next: Co-applicant');
    expect(app.see('Choose the activity type for Agriculture.')).toBe(true);
    await choose(app, 'Activity type', 'DAIRY');
    await app.press('Next: Co-applicant');
    expect(app.see('Enter the income for Dairy.')).toBe(true);
    await money(app, 'milk', '20000');
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
    await money(app, 'FOOD', '5000');
    await app.press('Check eligibility');
    expect(lastCall('PUT', /\/income$/)!.body).toEqual({
      activities: [{ category: 'Agriculture', activityType: 'DAIRY', lines: [{ item: 'MILK_LIVESTOCK', amount: 20000, period: 'MONTH' }] }],
      otherIncome: {}, householdExpenses: { FOOD: 5000 }, declaredOtherEmi: 0,
    });
    await app.unmount();
  });

  test('the panel decides the business details: required ones are asked, hidden ones are gone', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, undefined, { setup: () => Object.assign(fake.api().fields, { workers: 'required', seasonality: 'hidden' }) });
    expect(app.see('Seasonality')).toBe(false);
    await choose(app, 'Activity type', 'DAIRY');
    await money(app, 'milk', '20000');
    await app.press('Next: Co-applicant');
    expect(app.see('Fill workers for Dairy.')).toBe(true);
    await app.unmount();
  });

  test('the form saves lookup codes, the server result decides, and Continue opens the loan application', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'eligible' });
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
    await app.press('Check eligibility');

    const body = lastCall('PUT', /\/income$/)!.body;
    expect(body.activities[0]).toEqual(expect.objectContaining({ category: 'Agriculture', activityType: 'CROP_DAIRY', placeOfBusiness: 'FIELD', seasonality: 'SEASONAL_2' }));
    expect(body.activities[0].lines).toEqual(
      expect.arrayContaining([{ item: 'KHARIF_SALE', amount: 18000, period: 'SEASON', timesPerYear: 1 }, { item: 'MILK_LIVESTOCK', amount: 6000, period: 'MONTH' }]),
    );
    expect(body.householdExpenses).toEqual(expect.objectContaining({ FOOD: 5000, EDUCATION: 1500 }));
    // The husband is the co-applicant now (25 Dec 2026), not a line of other income.
    expect(body.otherIncome).toEqual({ PENSION_SCHEMES: 1000 });
    expect(body.coApplicant).toEqual({ name: 'Husband', relation: 'SPOUSE', incomeType: 'BUSINESS', occupation: 'FARMING', monthlyIncome: 9000 });

    expect(app.see('Eligible · assessment saved')).toBe(true);
    expect(app.see('₹37,000')).toBe(true); // the server's eligible amount
    await app.press('Continue to loan application');
    app.expectRoute(R.LOAN_APPLICATION);
    await app.unmount();
  });

  test('a refusal still saves (200): the card names the rule and the only way on is Re-check', async () => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'incomeOverCap' });
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
    await app.press('Check eligibility');
    expect(fake.api().customers.values().next().value!.income.result.eligible).toBe(false);
    expect(app.see('Cannot be a microfinance loan')).toBe(true);
    expect(app.see('Assessment saved · not eligible')).toBe(true);
    expect(app.see('Continue to loan application')).toBe(false);
    await app.press('Re-check entries');
    expect(app.see('Next: Co-applicant')).toBe(true);
    await app.unmount();
  });

  test('4 steps (25 Dec 2026): a salary, a married son and the co-applicant go in one save; "Recorded only" is shown; no Spouse earnings line', async () => {
    const app = await launch(R.INCOME_ASSESSMENT);
    expect(['Income', 'Co-applicant', 'Expenses', 'Result'].every(part => app.see(part))).toBe(true);
    expect(app.see('SPOUSE_EARNINGS')).toBe(false); // the fake lookups label a code with itself
    expect(app.see('PENSION_SCHEMES')).toBe(true);

    await app.press('Salary', { exact: true });
    expect(app.see('Activity type')).toBe(false);
    await app.press('Next: Co-applicant');
    expect(app.see('Enter the employer for the salary.')).toBe(true);
    await app.type('Where she works', 'Rampur School');
    await app.type('For example Cook', 'Cook');
    await money(app, 'salary', '6000');

    await app.press('Add an earner at home');
    await app.type('Full name', 'Amit Yadav');
    await choose(app, 'Relation to her', 'SON');
    await choose(app, 'Work', 'DAILY_WAGE');
    await app.type('₹ a month', '4000');
    await app.press('Business', { exact: true });
    await app.press('Next: Co-applicant');
    expect(app.see('Earner 1: Say if married or unmarried')).toBe(true); // a son: asked before going on
    await app.press('Married', { exact: true });
    expect(app.see('Recorded only')).toBe(true);
    await app.press('Unmarried', { exact: true });
    expect(app.see('Counts for the loan')).toBe(true);
    await app.press('Married', { exact: true });

    await app.press('Next: Co-applicant');
    expect(app.see('What does the co-applicant earn?')).toBe(true);
    await app.type('Full name', 'Ramesh Yadav');
    await app.press('Next: Expenses');
    expect(app.see('Co-applicant: Choose the relation')).toBe(true); // started, so it must be complete
    await choose(app, 'Relation to her', 'SPOUSE');
    await choose(app, 'Work', 'FARMING');
    await app.type('₹ a month', '8000');
    await app.press('Business', { exact: true });
    await app.press('Next: Expenses');
    expect(app.see('Household expenses')).toBe(true); // business and home costs are one step; a salary has no costs
    expect(app.see('Cook expenses')).toBe(false);
    expect(fake.calls.some(c => c.method === 'PUT')).toBe(false); // nothing is saved before the end of step 3
    await money(app, 'FOOD', '4000');
    await app.press('Check eligibility');

    expect(lastCall('PUT', /\/income$/)!.body).toEqual({
      activities: [{ category: 'Salary', employerName: 'Rampur School', jobTitle: 'Cook', lines: [{ item: 'SALARY', amount: 6000 }] }],
      members: [{ name: 'Amit Yadav', relation: 'SON', unmarried: false, incomeType: 'BUSINESS', occupation: 'DAILY_WAGE', monthlyIncome: 4000 }],
      coApplicant: { name: 'Ramesh Yadav', relation: 'SPOUSE', incomeType: 'BUSINESS', occupation: 'FARMING', monthlyIncome: 8000 },
      otherIncome: {}, householdExpenses: { FOOD: 4000 }, declaredOtherEmi: 0,
    });
    // The married son's 4,000 is saved but not counted: 6,000 + 8,000.
    const saved = fake.api().customers.values().next().value!.income;
    expect(saved.result).toEqual(expect.objectContaining({ householdIncomeMonthly: 14000, coApplicantIncome: 8000 }));
    expect(saved.members[0].counted).toBe(false);
    expect(app.see('+ Co-applicant income')).toBe(true);
    expect(app.see('Monthly Income Eligibility')).toBe(true);
    await app.unmount();
  });

  test.each([
    ['members.0.unmarried', 'Tell us how she earns'],
    ['coApplicant.name', 'What does the co-applicant earn?'],
    ['householdExpenses.FOOD', 'What do the business and the household spend?'],
  ])('a server error on %s opens its step with the message', async (field, title) => {
    const app = await launch(R.INCOME_ASSESSMENT, { scenario: 'eligible' }, {
      setup: () => fake.api().failNext.set(`PUT /mobile/customers/${ID}/income`, [400, { error: 'Not right', code: 'VALIDATION', fields: { [field]: 'Not right' } }]),
    });
    await app.press('Next: Co-applicant');
    await app.press('Next: Expenses');
    await app.press('Check eligibility');
    expect(app.see(title)).toBe(true);
    expect(app.see('Not right')).toBe(true);
    await app.unmount();
  });

  test('a saved assessment pre-fills the form and opening without a passed credit check shows the server error', async () => {
    const saved = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'income' });
    expect(hosts(saved, p => typeof p.onChangeText === 'function' && p.value === '10,000')).toHaveLength(1); // spouse earnings saved before 25 Dec 2026: still shown, on step 1
    await saved.unmount();

    const early = await launch(R.INCOME_ASSESSMENT, undefined, { stage: 'kyc' });
    expect(early.see('Could not load the income assessment')).toBe(true);
    expect(early.see('Finish the earlier step first')).toBe(true);
    await early.unmount();
  });
});

describe('stage 3 · loan application (19, 20)', () => {
  test('schemes and limits come from 19; blockers are named; Save sends 20, shows the server’s quote and opens the center step', async () => {
    const app = await launch(R.LOAN_APPLICATION);
    expect(lastCall('GET', /\/application$/)).toBeTruthy();
    expect(app.see('Income Generation')).toBe(true);
    expect(['Scheme & use', 'People', 'Documents'].every(step => app.see(step))).toBe(true);
    await app.press('Emergency'); // no loan-use block for this scheme
    expect(app.see('Emergency needs no loan-use details.')).toBe(true);
    await stuck(app, 'Next: People'); // no tenure is chosen for the agent
    expect(app.see('Choose the tenure')).toBe(true);
    await app.press('12 mo');
    await app.press('Next: People');
    await stuck(app, 'Next: Documents');
    expect(app.see('Still needed: Co-applicant name, Co-applicant date of birth')).toBe(true);
    await app.type('Co-applicant name', 'Ramesh Yadav');
    await pickDate(app, '01/01/1985');
    await app.press('Next: Documents');
    await app.press('Save & see the instalment');

    const body = lastCall('PUT', /\/application$/)!.body;
    expect(body).toEqual(expect.objectContaining({ productId: 3, amount: 10000, tenureMonths: 12, frequency: 'MONTHLY', insuranceCover: 'SINGLE', coApplicant: expect.objectContaining({ name: 'Ramesh Yadav', relation: 'HUSBAND', dob: '01/01/1985' }) }));
    expect(body.utilisation).toBeUndefined();
    expect(app.see('She gets in hand')).toBe(true);
    expect(app.see('APR')).toBe(true);
    expect(app.see('Bank Passbook. Needed before the customer confirms the loan.')).toBe(true);
    await app.press('Continue', { exact: true });
    app.expectRoute(R.CENTERS);
    await app.unmount();
  });

  test('a server field error opens the part with that field', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, {
      stage: 'applied',
      setup: () => fake.api().failNext.set('PUT /mobile/customers/1649/application', [400, { error: 'Choose a longer tenure', code: 'VALIDATION', fields: { tenureMonths: 'Choose a longer tenure' } }]),
    });
    for (const part of ['People', 'Documents']) await app.press(`Next: ${part}`);
    await app.press('Save & see the instalment');
    app.expectRoute(R.LOAN_APPLICATION);
    expect(app.see('Choose the scheme and amount')).toBe(true); // back on part 1
    expect(app.see('Choose a longer tenure')).toBe(true);
    await app.unmount();
  });

  test('a refused save that is about no input stays above Save (the same card as in onboarding) and can be closed', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, {
      stage: 'applied',
      setup: () => fake.api().failNext.set('PUT /mobile/customers/1649/application', [400, { error: 'The co-applicant is on the negative list', code: 'LEAD_BLOCKED' }]),
    });
    for (const part of ['People', 'Documents']) await app.press(`Next: ${part}`);
    await app.press('Save & see the instalment');
    app.expectRoute(R.LOAN_APPLICATION);
    expect(app.see('Not saved')).toBe(true);
    expect(app.see('The co-applicant is on the negative list')).toBe(true);
    const close = app.tree.root.findAll(n => n.props.accessibilityLabel === 'Close this message' && typeof n.props.onPress === 'function')[0];
    await ReactTestRenderer.act(async () => close.props.onPress());
    expect(app.see('Not saved')).toBe(false);
    await app.unmount();
  });

  test('a closed scheme cannot be chosen; a panel change after saving is told; the documents of the scheme upload here', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, {
      stage: 'applied',
      setup: () => {
        fake.api().schemes[1].startsOn = '2027-01-05';
      },
    });
    expect(app.see('Starts 05/01/2027')).toBe(true);
    [...fake.api().customers.values()][0].problems = ['Supplier name is now required'];
    await act(() => store.dispatch(loanRequests.fetchApplication()));
    expect(app.see('Supplier name is now required')).toBe(true);
    await app.press('Next: People');
    await app.press('Next: Documents');
    expect(app.see('1 of 2 uploaded')).toBe(true);
    await app.press('Upload');
    await app.press('Take a photo');
    expect(lastCall('POST', /\/documents\/HOUSE_PHOTO$/)).toBeTruthy();
    expect(app.see('2 of 2 uploaded')).toBe(true);
    await app.unmount();
  });

  test('25 Dec 2026: only the last 4 digits of the Aadhaar are typed, its two photos sit under the person, insurance is No or Single', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, { setup: () => { fake.api().schemes[1].fields = { ...fake.api().schemes[1].fields, 'coApplicant.aadhaar': 'required' }; } });
    await app.press('Emergency');
    await app.press('12 mo');
    expect(app.see('Single · ₹150')).toBe(true); // 1.5 % of ₹10,000, from the scheme's insuranceCovers
    expect(app.see('Double')).toBe(false); // the panel has no price for both
    await app.press('No', { exact: true });
    await app.press('Next: People');
    await app.type('Co-applicant name', 'Ramesh Yadav');
    await pickDate(app, '01/01/1985');
    await stuck(app, 'Next: Documents');
    expect(app.see('Still needed: Co-applicant Aadhaar (last 4 digits)')).toBe(true);
    await app.type('Last 4 digits only', '67');
    await stuck(app, 'Next: Documents');
    await app.type('Last 4 digits only', '6789');
    expect(app.see('Co-applicant Aadhaar (front)')).toBe(true);
    expect(app.see('cover the first 8 digits')).toBe(true);
    expect(app.see('Nominee Aadhaar (front)')).toBe(false); // she is the nominee too
    await app.press('Next: Documents');
    await app.press('Save & see the instalment');
    const body = lastCall('PUT', /\/application$/)!.body;
    expect(body).toEqual(expect.objectContaining({ insuranceCover: 'NONE', coApplicant: expect.objectContaining({ aadhaarLast4: '6789' }), nominee: { sameAsCoApplicant: true } }));
    expect(body).not.toHaveProperty('insurance');
    expect(JSON.stringify(body)).not.toMatch(/\d{12}/); // never a whole Aadhaar number
    await app.unmount();
  });

  test('submitted: the form is read only', async () => {
    const app = await launch(R.LOAN_APPLICATION, undefined, { stage: 'applied' });
    [...fake.api().customers.values()][0].application!.status = 'Submitted';
    await act(() => store.dispatch(onboardingRequests.getCustomer([...fake.api().customers.keys()][0])));
    expect(app.see('it can no longer be changed')).toBe(true);
    expect(app.see('Next: People')).toBe(false);
    expect(app.see('Replace')).toBe(false);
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

    // 5 · group: the same center now offers the group; create it (28) with members (31)
    app.expectRoute(R.CENTER_DETAIL);
    expect(app.see('Next: her group')).toBe(true);
    await app.press('Create a group');
    await app.type('e.g. Durga Mahila', 'Durga Mahila');
    await app.press('Create group');
    // The group opens with the server's list of who can join; the open customer is ticked already.
    app.expectRoute(R.GROUP);
    expect(lastCall('GET', /\/groups\/1\/candidates$/)).toBeTruthy();
    for (const name of ['Kamla Devi', 'Rekha Yadav', 'Pushpa Devi']) await app.press(name);
    await app.press('Add 4');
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
    expect(lastCall('POST', /\/pledge$/)!.body).toEqual(expect.objectContaining({ latitude: 26.8512, longitude: 80.9496 }));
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

    // 6 · confirmation: KFS (36) -> consents -> OTP (37) -> both signatures -> confirm (38)
    await app.press('Continue to confirmation');
    app.expectRoute(R.KFS);
    expect(app.see('Key Fact Statement')).toBe(true); // the server's own rows (kfsText)
    expect(app.see('Loan amount₹30,000.00')).toBe(true);
    // English too: no consents until the officer ticks that he read it out.
    await stuck(app, 'Next: Consents');
    await app.press('I read the KFS out to the customer');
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
    expect(confirm).toEqual(expect.objectContaining({ latitude: 26.8512, longitude: 80.9496 }));
    await app.wait(0);
    app.expectRoute(R.APPLICATION_STATUS);
    expect(fake.api().customers.get(sunita)!.application!.status).toBe('Submitted');
    await app.unmount();
  }, 30000); // the whole of stages 4-6 in one walk

  test('pull to refresh on the group shows what the Branch Manager did meanwhile', async () => {
    const app = await launch(R.GROUP, { groupId: 1 }, { stage: 'grouped', setup: () => undefined });
    fake.api().groups.get(1)!.status = 'GRT failed';
    await act(() => app.tree.root.findAll(n => typeof n.props.onRefresh === 'function').pop()!.props.onRefresh());
    expect(app.see('GRT failed')).toBe(true);
    await app.unmount();
  });

  test('a passed group opened with no customer open: a member’s row leads to her confirmation', async () => {
    const app = await launch(R.GROUP, { groupId: 1 }, { stage: null, setup: () => fake.seedCustomer('grouped') });
    await app.press('Sunita Devi');
    app.expectRoute(R.KFS);
    expect(app.see('Read these terms to Sunita')).toBe(true);
    await app.unmount();
  });

  test('a center that meets at another frequency is refused with the way out (26 FREQUENCY_MISMATCH)', async () => {
    const app = await launch(R.CENTER_DETAIL, { centerId: 1, pick: true }, { stage: 'applied', setup: () => fake.seedCenter({ meetingFrequency: 'MONTHLY' }) });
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
    await app.press('I read the KFS out to the customer');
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
    app.expectRoute(R.CUSTOMER_ONBOARDING); // a new loan starts only when the agent taps it there
    await app.unmount();
  });

  /** Reads, ticks, OTP and both signatures, up to the Confirm button. */
  const readyToConfirm = async (app: App) => {
    await app.press('Next: Consents');
    for (const c of fake.LOAN_CONSENTS) await app.press(c.title);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('1 · Borrower');
    await sign(app);
    await app.press('2 · Co-applicant');
    await sign(app);
  };

  test('another language is another KFS: ticks, OTP and signatures start over, and 37 / 38 carry that language', async () => {
    const app = await launch(R.KFS);
    await app.press('I read the KFS out to the customer');
    await app.press('Next: Consents');
    await app.press(fake.LOAN_CONSENTS[0].title);
    expect(app.see('1 of 3 agreed')).toBe(true);
    await app.press('Read terms');
    await act(() => app.tree.root.findAll(n => n.type === AppDropdown && n.props.title === 'KFS language').pop()!.props.onSelect('hi'));
    expect(app.see('मुख्य तथ्य विवरण (KFS)')).toBe(true);
    // Hindi: the officer must have read it out, and ticks that himself.
    await stuck(app, 'Next: Consents');
    await app.press('I read the KFS out to the customer');
    await readyToConfirm(app);
    expect(lastCall('POST', /\/confirmation\/otp$/)!.body).toEqual({ language: 'hi' });
    await app.press('Confirm & send');
    expect(lastCall('POST', /\/confirmation$/)!.body).toEqual(expect.objectContaining({ language: 'hi', readAloud: true }));
    await app.unmount();
  });

  test('credit sends it back: the reason first, then a fix and a new confirmation', async () => {
    const app = await launch(R.APPLICATION_STATUS, undefined, { stage: 'grouped' });
    const r = [...fake.api().customers.values()][0];
    fake.sendBack(r, 'Quotation is not readable');
    await act(() => store.dispatch(onboardingRequests.getCustomer(r.id)));
    expect(app.see('Quotation is not readable')).toBe(true);
    expect(app.see('Fix the loan')).toBe(true);
    await app.press('Confirm again');
    app.expectRoute(R.KFS);
    expect(app.see('Sent back by credit')).toBe(true);
    await app.type('Credit reads this', 'New photo of the quotation');
    await app.press('I read the KFS out to the customer');
    await readyToConfirm(app);
    await app.press('Confirm & send');
    expect(lastCall('POST', /\/confirmation$/)!.body.fixNote).toBe('New photo of the quotation');
    await app.wait(0);
    app.expectRoute(R.APPLICATION_STATUS);
    expect(app.see('Credit is reviewing')).toBe(true);
    await app.unmount();
  });

  test('credit sanctions less: both amounts show, the customer accepts the revised KFS, the loan stays Sanctioned', async () => {
    const app = await launch(R.APPLICATION_STATUS, undefined, { stage: 'grouped' });
    const r = [...fake.api().customers.values()][0];
    r.confirmedAt = '2026-12-20T06:38:16.537Z';
    fake.sanction(r, 15000);
    await act(() => store.dispatch(onboardingRequests.getCustomer(r.id)));
    expect(app.see('₹15,000₹30,000')).toBe(true); // the old amount is struck through
    expect(app.see('Show the animal after purchase')).toBe(true);
    await app.press('Customer accepts the revised KFS');
    app.expectRoute(R.KFS);
    expect(app.see('Credit approved other terms')).toBe(true);
    await app.press('I read the KFS out to the customer');
    await readyToConfirm(app);
    await app.press('Confirm & send');
    await app.wait(0);
    expect(r.application!.status).toBe('Sanctioned');
    expect(r.decision.revisedKfsRequired).toBe(false);
    app.expectRoute(R.APPLICATION_STATUS);
    expect(app.see('Get ready for the payout')).toBe(true);
    await app.press('Get ready for the payout');
    app.expectRoute(R.PRE_DISBURSEMENT);
    await app.unmount();
  });

  test('rejected: the reason and the day she may apply again; a missing document blocks the confirmation', async () => {
    const app = await launch(R.APPLICATION_STATUS, undefined, { stage: 'grouped' });
    const r = [...fake.api().customers.values()][0];
    fake.reject(r, 'The income does not support the amount');
    await act(() => store.dispatch(onboardingRequests.getCustomer(r.id)));
    expect(app.see('The income does not support the amount')).toBe(true);
    expect(app.see('New application from 19/01/2027')).toBe(true);
    await app.unmount();

    const kfs = await launch(R.KFS, undefined, { stage: 'grouped' });
    [...fake.api().customers.values()][0].docs.BANK_PASSBOOK!.status = 'rejected';
    await act(() => store.dispatch(loanRequests.fetchConfirmation()));
    expect(kfs.see('Bank Passbook is rejected')).toBe(true);
    await kfs.press('Bank Passbook is rejected');
    kfs.expectRoute(R.LOAN_APPLICATION);
    await kfs.unmount();
  });
});
