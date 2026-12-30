/**
 * Saves that can be sent again (25 Dec 2026; 5, 12 to 15, 18, 23, 33, 34): one Idempotency-Key per record, the same key when the
 * same record is sent again after a lost answer, `{ repeated: true, id }` read as "saved", and X-Base-Version with 409 VERSION_CONFLICT.
 */
import ReactTestRenderer from 'react-test-renderer';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/common/utils/const';
import { AppDatePicker, AppDropdown, AppTextInput } from '../src/common/components';
import { newRecordKey } from '../src/reduxSaga/Request/common/repeatSafe';

jest.useFakeTimers();

const ID = 1649;
const act = (fn: () => unknown) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const input = (app: App, title: string) => app.tree.root.findAll(n => n.type === AppTextInput && n.props.title === title).pop()!;
const typeHouse = (app: App, value: string) => act(() => input(app, 'House no. / ward').props.onChangeText(value));
const saves = (path: RegExp) => fake.calls.filter(c => c.method !== 'GET' && path.test(c.path));
const ADDRESS = /\/address$/;

test('a record key is 8 to 64 letters, digits and "-", and differs every time', () => {
  const keys = Array.from({ length: 50 }, newRecordKey);
  keys.forEach(k => expect(k).toMatch(/^[A-Za-z0-9-]{8,64}$/));
  expect(new Set(keys).size).toBe(50);
});

test('13 carries its key and the version the form had when it was opened', async () => {
  const app = await launch(R.ADDRESS, { change: true }, { stage: 'checked' });
  await typeHouse(app, 'H-12');
  await app.press('Save address');
  const [save] = saves(ADDRESS);
  expect(save.key).toMatch(/^[A-Za-z0-9-]{8,64}$/);
  expect(save.baseVersion).toBe('address-v0');
  await app.unmount();
});

test('the answer is lost: the same form sent again has the same key, is saved once, and "repeated" reads the file again', async () => {
  const app = await launch(R.ADDRESS, { change: true }, { stage: 'checked', setup: () => fake.api().loseNext.add(`PUT /mobile/customers/${ID}/address`) });
  await typeHouse(app, 'H-12');
  await app.press('Save address');
  app.expectRoute(R.ADDRESS); // no answer: not "saved"
  expect(fake.api().customers.get(ID)!.address.house).toBe('H-12'); // but the server has it
  await app.press('Save address');
  const [first, second] = saves(ADDRESS);
  expect(second.key).toBe(first.key);
  // { repeated: true, id } has no customer file in it: the app reads the file by that id
  expect(fake.calls[fake.calls.length - 1]).toEqual(expect.objectContaining({ method: 'GET', path: `/mobile/customers/${ID}` }));
  expect(fake.api().customers.get(ID)!.ver!.address).toBe(1); // saved once
  expect(app.see('Address saved')).toBe(true);
  await app.unmount();
});

test('no network at all, then the entries change: that is a new record with a new key', async () => {
  const app = await launch(R.ADDRESS, { change: true }, { stage: 'checked', setup: () => fake.api().failNext.set(`PUT /mobile/customers/${ID}/address`, 'network') });
  await typeHouse(app, 'H-12');
  await app.press('Save address');
  await typeHouse(app, 'H-13');
  await app.press('Save address');
  const [first, second] = saves(ADDRESS);
  expect(second.key).not.toBe(first.key);
  expect(fake.api().customers.get(ID)!.address.house).toBe('H-13');
  await app.unmount();
});

test('changed by someone else (409 VERSION_CONFLICT): nothing is saved; "Keep mine" saves over it with the new version', async () => {
  const app = await launch(R.ADDRESS, { change: true }, { stage: 'checked' });
  fake.changedElsewhere(fake.api().customers.get(ID)!, 'address');
  await typeHouse(app, 'H-12');
  await app.press('Save address');
  app.expectRoute(R.ADDRESS);
  expect(app.see('Changed by someone else')).toBe(true);
  expect(fake.api().customers.get(ID)!.address.house).not.toBe('H-12');
  await app.press('Keep mine');
  expect(app.see('Changed by someone else')).toBe(false);
  await app.press('Save address');
  expect(saves(ADDRESS)[1].baseVersion).toBe('address-v1');
  expect(fake.api().customers.get(ID)!.address.house).toBe('H-12');
  await app.unmount();
});

test('"Discard mine" reads the server’s file again and saves nothing', async () => {
  const app = await launch(R.ADDRESS, { change: true }, { stage: 'checked' });
  const before = fake.api().customers.get(ID)!.address.house;
  fake.changedElsewhere(fake.api().customers.get(ID)!, 'address');
  await typeHouse(app, 'H-12');
  await app.press('Save address');
  await app.press('Discard mine');
  expect(fake.calls[fake.calls.length - 1]).toEqual(expect.objectContaining({ method: 'GET', path: `/mobile/customers/${ID}` }));
  expect(saves(ADDRESS)).toHaveLength(1);
  expect(fake.api().customers.get(ID)!.address.house).toBe(before);
  await app.unmount();
});

test('a new customer whose answer is lost is not created twice: the same form again answers "repeated" and her file opens', async () => {
  const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null, setup: () => fake.api().loseNext.add('POST /mobile/customers') });
  await app.type('As on Aadhaar', 'Sunita Devi');
  await app.type('10 digits', '9812304310');
  await act(() => app.tree.root.findAll(n => n.type === AppDropdown && (n.props.sheetTitle === 'Gender' || n.props.title === 'Gender')).pop()!.props.onSelect('Female'));
  await act(() => app.tree.root.findAllByType(AppDatePicker).pop()!.props.onChange('12/04/1988'));
  await app.type('6 digits', '226301');
  await app.type('Village', 'Rampur');
  await app.press('Save & continue');
  app.expectRoute(R.NEW_CUSTOMER); // the answer never came
  expect(fake.api().customers.size).toBe(1);
  await app.press('Save & continue');
  const posts = fake.calls.filter(c => c.method === 'POST' && c.path === '/mobile/customers');
  expect(posts).toHaveLength(2);
  expect(posts[1].key).toBe(posts[0].key);
  expect(fake.api().customers.size).toBe(1);
  expect(app.route()).not.toBe(R.NEW_CUSTOMER); // her file was read by the id of the repeated answer, and the next step opened
  await app.unmount();
});

test('income: the customer file is read again when the screen opens, so a change made meanwhile is no false conflict', async () => {
  const app = await launch(R.APPLICATION_HUB, undefined, { stage: 'income' });
  fake.changedElsewhere(fake.api().customers.get(ID)!, 'income'); // after the phone loaded her file
  await app.press('Household Income');
  app.expectRoute(R.INCOME_ASSESSMENT);
  const opened = fake.calls.map(c => `${c.method} ${c.path}`);
  expect(opened.indexOf(`GET /mobile/customers/${ID}`)).toBeLessThan(opened.indexOf(`GET /mobile/customers/${ID}/income`));
  for (const label of ['Next: Co-applicant', 'Next: Expenses', 'Check eligibility']) await app.press(label);
  expect(saves(/\/income$/)[0].baseVersion).toBe('income-v1');
  expect(app.see('Changed by someone else')).toBe(false);
  await app.unmount();
});
