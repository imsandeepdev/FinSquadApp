/** Keyboard "Next" in the forms: text field -> next text field, or opens the next empty dropdown / calendar. */
import ReactTestRenderer from 'react-test-renderer';
import { Modal, Platform, TextInput } from 'react-native';
import { App, fake, launch, settle } from './helpers/flow';
import { AppTextInput } from '../src/components';
import CalendarModal from '../src/components/CalendarModal';
import { MFI_ROUTES as R } from '../src/utils/const';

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

test('New customer: name, mobile, gender sheet, calendar, PAN, PIN, village', async () => {
  const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  expect(await focusedBy(app, () => next(app, 'Full name'))).toBe('Mobile');
  expect(openSheet(app)).toBeUndefined();

  await next(app, 'Mobile');
  expect(app.see('Female')).toBe(true); // gender sheet
  await pick(app, 'Female');
  expect(app.see('Wed')).toBe(true); // calendar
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
  expect(openSheet(personal)).toBeDefined(); // education
  await act(() => openSheet(personal)!.props.onRequestClose());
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

test('Android has no onDismiss: the next field follows after the sheet animation', async () => {
  const os = jest.replaceProperty(Platform, 'OS', 'android');
  const app = await launch(R.NEW_CUSTOMER, undefined, { stage: null });
  await next(app, 'Mobile');
  await app.press('Female', { exact: true });
  expect(openSheet(app)).toBeUndefined();
  await app.wait(400);
  expect(app.see('Wed')).toBe(true);
  os.restore();
  await app.unmount();
});
