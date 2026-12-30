/**
 * A new customer starts with the Aadhaar (27 Dec 2026): 89 (number and consent), 90 (the card), then 5 with `verificationId` and the
 * customer's own mobile. Name, birth date, gender and address are not typed. The form typed by hand stays for "no Aadhaar OTP".
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/common/utils/const';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const typeOtp = (app: App, value: string) =>
  act(() => app.tree.root.findAll(n => n.props.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
const input = (app: App, title: string) => app.tree.root.findAll(n => n.props.title === title && typeof n.props.onChangeText === 'function')[0];
const posts = (path: string) => fake.calls.filter(c => c.method === 'POST' && c.path === path);

/** Aadhaar numbers with a valid check digit; the test UIDAI answers by the last 4 digits. */
const ELSEWHERE = '234764342222';
const TOO_OLD = '234764344444';
const MINE = '234764386666';

const toCard = async (app: App, number = fake.AADHAAR) => {
  await app.type('12 digits', number);
  await app.press('Send OTP');
  await typeOtp(app, fake.OTP);
  await app.press('Verify OTP');
};

test('Aadhaar number -> OTP -> the card -> her own mobile -> the customer is made and the consent opens', async () => {
  const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  expect(app.see('Full name')).toBe(false); // nothing of the card is typed
  expect(app.see('10 digits')).toBe(false); // no mobile on the first screen
  await stuck(app, 'Send OTP');
  await app.type('12 digits', '234567890123'); // a wrong check digit: said under the field, nothing is sent
  expect(input(app, 'Aadhaar number').props.isError).toBe(true);
  await stuck(app, 'Send OTP');
  await app.type('12 digits', fake.AADHAAR);
  await app.press('Send OTP');
  expect(posts('/mobile/aadhaar/otp').pop()!.body).toEqual({ aadhaarNumber: fake.AADHAAR, consents: [{ type: 'aadhaar_ekyc', version: 'aadhaar-ekyc-v1' }] });
  expect(input(app, 'Aadhaar number').props.locked).toBe(true);

  await typeOtp(app, '111111');
  await app.press('Verify OTP');
  expect(app.see('That OTP is not correct. 2 left.')).toBe(true);
  await typeOtp(app, fake.OTP);
  await app.press('Verify OTP');
  for (const line of ['Anita Yadav', '14 Mar 1988 · age 38', 'Suresh Yadav', 'House 42, Ward 3, Rampur, Kothi, Lucknow, Uttar Pradesh, 226301', `XXXX XXXX ${fake.AADHAAR.slice(-4)}`]) {
    expect(app.see(line)).toBe(true);
  }
  expect(app.text()).not.toContain(fake.AADHAAR); // the full number is gone from the screen
  expect(app.see('Lives now at')).toBe(false);

  await stuck(app, 'Save & continue'); // her mobile first
  fake.seedCustomer('captured', { mobile: '9811111111' });
  await app.type('10 digits', '9811111111'); // another customer's number: under Mobile, the card stays
  await app.press('Save & continue');
  expect(input(app, 'Customer’s own mobile').props.errorMessage).toBe('This mobile is on another customer. Enter her own number.');
  expect(app.see('Anita Yadav')).toBe(true);
  app.expectRoute(R.NEW_CUSTOMER);
  await act(() => input(app, 'Customer’s own mobile').props.onChangeText('9812300001'));
  await app.press('Save & continue');
  expect(posts('/mobile/customers').pop()!.body).toEqual({ verificationId: 41, mobile: '9812300001' });
  expect(posts('/mobile/aadhaar/otp')).toHaveLength(1); // the Aadhaar was not asked again for the second mobile
  app.expectRoute(R.CONSENT);
});

test('the branch does not serve the PIN of the card: where she lives now goes with 5', async () => {
  const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  await toCard(app, ELSEWHERE);
  expect(app.see('Lives now at')).toBe(true);
  expect(app.see('Lucknow Branch does not serve PIN 261001. Where does she live now?')).toBe(true);
  await app.type('10 digits', '9812300002');
  await stuck(app, 'Save & continue'); // PIN and village first
  await app.type('6 digits', '226301');
  await app.type('Village', 'Rampur');
  await app.press('Save & continue');
  expect(posts('/mobile/customers').pop()!.body).toEqual({ verificationId: 41, mobile: '9812300002', pin: '226301', village: 'Rampur' });
  app.expectRoute(R.CONSENT);
});

test('outside the age policy: the message, and no way on; already this officer’s customer: "Open the customer"', async () => {
  const old = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  await toCard(old, TOO_OLD);
  expect(old.see('Only customers aged 18 to 60 can be added.')).toBe(true);
  expect(old.see('10 digits')).toBe(false);
  await stuck(old, 'Save & continue');
  await old.unmount();

  const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null, setup: () => void fake.seedCustomer('consented') });
  await toCard(app, MINE);
  expect(app.see('Already your customer')).toBe(true);
  expect(app.see('Save & continue')).toBe(false);
  await app.press('Open the customer');
  expect(posts('/mobile/customers')).toHaveLength(0); // no second customer
  app.expectRoute(R.AADHAAR_KYC); // her file's next step
});

test('no Aadhaar OTP: UIDAI does not know the number, and the link, both open the form typed by hand', async () => {
  const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  await app.type('12 digits', '234764300000');
  await app.press('Send OTP');
  expect(app.see('No Aadhaar found for this number. Check the 12 digits.')).toBe(true);
  await app.press('Enter the details by hand');
  expect(app.see('Full name')).toBe(true);
  await app.unmount();

  const link = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  await link.press('No Aadhaar OTP? Enter the details by hand');
  expect(link.see('Full name')).toBe(true);
});

test('added by Aadhaar: the personal details come filled from the card, marked "From Aadhaar" until changed', async () => {
  const app = await launch(R.PERSONAL_DETAILS, undefined, { stage: 'photo', customer: { byAadhaar: true, careOf: { relation: 'Father', name: 'Mohan Lal' } } as any });
  const name = () => input(app, 'Father name');
  expect(name().props.value).toBe('Mohan Lal');
  expect(name().props.helperText).toBe('From Aadhaar');
  await act(() => name().props.onChangeText('Mohan Lal Yadav'));
  expect(name().props.helperText).toBeUndefined();
});
