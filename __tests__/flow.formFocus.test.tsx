/** Keyboard "Next" in the forms: text field -> next text field. A dropdown or calendar never opens by itself; after a pick only a text field gets focus. */
import ReactTestRenderer from 'react-test-renderer';
import { Modal, Platform, TextInput } from 'react-native';
import { App, fake, launch, settle } from './helpers/flow';
import { AppTextInput } from '../src/common/components';
import CalendarModal from '../src/common/components/CalendarModal';
import { MFI_ROUTES as R } from '../src/common/utils/const';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const native = (app: App, title: string) =>
  app.tree.root.findAll(n => n.type === AppTextInput && n.props.title === title).pop()!.findByType(TextInput);
/** Presses Next / Done and names the text field that got focus (null = none). */
const focusedBy = async (app: App, run: () => Promise<void>): Promise<string | null> => {
  const hit: string[] = [];
  app.tree.root.findAllByType(AppTextInput).forEach(i => {
    // Own function per input: the jest mock of TextInput shares one focus() between all of them.
    i.findAllByType(TextInput).forEach(t => { t.instance.focus = () => hit.push(i.props.title); });
  });
  await run();
  return hit.pop() ?? null;
};
const next = (app: App, title: string) => act(() => native(app, title).props.onSubmitEditing());
const openSheet = (app: App) => app.tree.root.findAllByType(Modal).find(m => m.props.visible);
/** Taps an option; the sheet is then really gone (iOS onDismiss). */
const pick = async (app: App, label: string) => {
  const { onDismiss } = openSheet(app)!.props;
  await app.press(label, { exact: true });
  await act(() => onDismiss());
};

test('New customer: name, mobile; gender and calendar open only on a tap; then PAN, PIN, village', async () => {
  const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
  expect(await focusedBy(app, () => next(app, 'Full name'))).toBe('Mobile');
  expect(openSheet(app)).toBeUndefined();

  // The gender dropdown follows: the keyboard closes, no sheet opens by itself.
  expect(native(app, 'Mobile').props.returnKeyType).toBe('done');
  expect(await focusedBy(app, () => next(app, 'Mobile'))).toBeNull();
  expect(openSheet(app)).toBeUndefined();

  await app.press('Select');
  expect(await focusedBy(app, () => pick(app, 'Female'))).toBeNull();
  expect(openSheet(app)).toBeUndefined(); // the calendar stays closed
  expect(app.see('Wed')).toBe(false);

  await app.press('DD/MM/YYYY');
  expect(app.see('Wed')).toBe(true);
  const calendar = app.tree.root.findByType(CalendarModal).props;
  expect(await focusedBy(app, async () => {
    await act(() => { calendar.onSelect(new Date(1990, 0, 15)); calendar.onClose(); });
    await act(() => calendar.onDismiss());
  })).toBe('PAN');
  expect(openSheet(app)).toBeUndefined();

  expect(await focusedBy(app, () => next(app, 'PAN'))).toBe('PIN code');
  expect(await focusedBy(app, () => next(app, 'PIN code'))).toBe('Village / town');
  expect(native(app, 'PIN code').props).toMatchObject({ returnKeyType: 'next', submitBehavior: 'submit' });
  expect(native(app, 'Village / town').props.returnKeyType).toBe('done');
  await app.unmount();
});

test('locked fields and dropdowns with a value are skipped; a correction does not move the agent', async () => {
  const app = await launch(R.NEW_CUSTOMER, { edit: true }, { stage: 'captured' });
  expect(await focusedBy(app, () => next(app, 'Mobile'))).toBe('PAN'); // gender and DOB are filled
  await app.press('Female');
  expect(openSheet(app)).toBeDefined();
  expect(await focusedBy(app, () => pick(app, 'Male'))).toBeNull();
  expect(openSheet(app)).toBeUndefined(); // the filled calendar stays closed
  await app.unmount();

  const locked = await launch(R.NEW_CUSTOMER, { edit: true }, { stage: 'aadhaar' });
  expect(native(locked, 'PAN').props.returnKeyType).toBe('done'); // PIN and village are locked
  await locked.unmount();
});

test('the other onboarding forms: Personal, Address, Other KYC, Aadhaar OTP', async () => {
  const personal = await launch(R.PERSONAL_DETAILS);
  await next(personal, 'Mother’s name');
  expect(openSheet(personal)).toBeUndefined(); // education waits for a tap
  expect(native(personal, 'Alternate mobile').props.returnKeyType).toBe('done');
  await personal.unmount();

  const address = await launch(R.ADDRESS);
  expect(await focusedBy(address, () => next(address, 'House no. / ward'))).toBe('Village / town');
  expect(await focusedBy(address, () => next(address, 'Post office'))).toBe('PIN code'); // District is locked
  expect(native(address, 'Years at address').props.returnKeyType).toBe('done');
  await address.press('Permanent address same as current');
  expect(await focusedBy(address, () => next(address, 'Years at address'))).toBe('Full address'); // appeared later
  await address.unmount();

  const kyc = await launch(R.OTHER_KYC);
  expect(await focusedBy(kyc, () => next(kyc, 'Voter ID (EPIC)'))).toBe('PAN');
  await kyc.unmount();

  const aadhaar = await launch(R.AADHAAR_KYC);
  await act(() => native(aadhaar, 'Aadhaar number').props.onChangeText(fake.AADHAAR));
  await aadhaar.press('Send OTP');
  expect(aadhaar.tree.root.findAllByType(TextInput).pop()!.props).toMatchObject({ textContentType: 'oneTimeCode', autoFocus: true });
  await aadhaar.unmount();
});

test('Android has no onDismiss: after the sheet animation the calendar still stays closed, a text field gets focus', async () => {
  const os = jest.replaceProperty(Platform, 'OS', 'android');
  const app = await launch(R.NEW_CUSTOMER, { byHand: true }, { stage: null });
  await app.press('Select');
  await app.press('Female', { exact: true });
  await app.wait(400);
  expect(openSheet(app)).toBeUndefined();
  expect(app.see('Wed')).toBe(false);

  await app.press('DD/MM/YYYY');
  const calendar = app.tree.root.findByType(CalendarModal).props;
  expect(await focusedBy(app, async () => {
    await act(() => { calendar.onSelect(new Date(1990, 0, 15)); calendar.onClose(); });
    await app.wait(400);
  })).toBe('PAN');
  os.restore();
  await app.unmount();
});
