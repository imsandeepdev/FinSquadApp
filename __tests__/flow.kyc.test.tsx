/**
 * Stage 1 KYC screens: Aadhaar is OTP only (no QR anywhere), the Address has no house photo, and every document of
 * Other KYC is uploaded through the shared upload sheet (camera / gallery, errors by toast, never an Alert).
 */
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { App, launch } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/utils/const';

jest.useFakeTimers();

const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); });
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const typeOtp = (app: App, value: string) =>
  act(() => app.tree.root.findAll(n => n.props.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
/** A control found by its accessibility label ("Remove Voter ID · front"). */
const tap = (app: App, label: string) =>
  act(() => app.tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').pop()!.props.onPress({ nativeEvent: {} }));

describe('Aadhaar KYC is OTP only', () => {
  test('consent -> number -> Send OTP -> OTP with resend -> verified card -> Take live photo', async () => {
    const app = await launch(R.AADHAAR_KYC);
    for (const qr of ['Scan QR', 'Secure QR', 'Back to QR', 'Use OTP instead', 'offline']) expect(app.see(qr)).toBe(false);
    expect(app.see('Aadhaar consent')).toBe(true);
    expect(app.see('UIDAI OTP')).toBe(false); // not asked before Send OTP
    expect(app.see('Take live photo')).toBe(false); // no photo step before the Aadhaar is verified
    await app.press('Send OTP');
    expect(app.see('UIDAI OTP')).toBe(true);
    expect(app.see('resend 0:30')).toBe(true);
    await stuck(app, 'Verify OTP'); // 6 digits needed

    await typeOtp(app, '111111');
    await app.press('Verify OTP');
    expect(app.see('That OTP is not correct.')).toBe(true);

    for (let i = 0; i < 30; i++) await app.wait(1000);
    await app.press('Resend OTP');
    expect(app.see('resend 0:30')).toBe(true);

    await typeOtp(app, '123456');
    await app.press('Verify OTP');
    for (const t of ['Sunita Devi', '12 Apr 1988', 'Female', 'Ward 6, House 112', 'XXXX XXXX 4821', 'Aadhaar OTP']) expect(app.see(t)).toBe(true);
    await app.press('Take live photo');
    app.expectRoute(R.FACE_MATCH);
    await app.unmount();
  });
});

describe('Address has no house photo', () => {
  test('the section is gone and Save & continue only needs the address fields', async () => {
    const app = await launch(R.ADDRESS);
    for (const t of ['House photo', 'Retake', 'Take photo', 'm from']) expect(app.see(t)).toBe(false);
    expect(app.see('Permanent address same as current')).toBe(true);
    await app.press('Save & continue');
    app.expectRoute(R.OTHER_KYC);
    await app.unmount();
  });
});

describe('Other KYC · upload sheet', () => {
  test('no ration card; Upload -> Take a photo adds a thumbnail, Uploaded chip and bumps the counter', async () => {
    const app = await launch(R.OTHER_KYC);
    expect(app.see('Ration')).toBe(false);
    expect(app.see('2 of 3 uploaded')).toBe(true);
    for (const t of ['Voter ID · front', 'Voter ID · back', 'Not needed', 'Bank passbook · first page']) expect(app.see(t)).toBe(true);

    await app.press('Upload');
    expect(app.see('Upload Bank passbook · first page')).toBe(true);
    expect(app.see('Choose from gallery')).toBe(true);
    await app.press('Take a photo');
    expect(launchCamera).toHaveBeenCalledTimes(1);
    expect(app.see('3 of 3 uploaded')).toBe(true);
    expect(app.see('Bank passbook · first page uploaded')).toBe(true); // toast
    expect(app.tree.root.findAll(n => n.props.source?.uri === 'file:///mock/photo.jpg').length).toBeGreaterThan(0); // thumbnail
    await app.press('Run credit check');
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });

  test('a removed required document gates the primary and says which one; Replace opens the sheet with Remove', async () => {
    const app = await launch(R.OTHER_KYC);
    await tap(app, 'Remove Voter ID · back');
    expect(app.see('1 of 3 uploaded')).toBe(true);
    await stuck(app, 'Run credit check');
    expect(app.see('Upload Voter ID · back to continue')).toBe(true);

    await tap(app, 'Replace Voter ID · front'); // replacing opens the sheet, with Remove for a file that exists
    expect(app.see('Upload Voter ID · front')).toBe(true);
    expect(app.see('Delete the uploaded file')).toBe(true);
    await app.press('Choose from gallery');
    expect(launchImageLibrary).toHaveBeenCalledTimes(1);

    await app.press('Upload'); // two Upload buttons (back, passbook): the helper takes the last one, the passbook
    await app.press('Take a photo');
    expect(app.see('2 of 3 uploaded')).toBe(true);
    await stuck(app, 'Run credit check');
    await app.press('Upload');
    await app.press('Take a photo');
    expect(app.see('3 of 3 uploaded')).toBe(true);
    expect(app.see('to continue')).toBe(false);
    await app.press('Run credit check');
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });

  test('cancel, picker errors and a missing native module are told by toast, never by Alert', async () => {
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const app = await launch(R.OTHER_KYC);
    const camera = launchCamera as jest.Mock;

    camera.mockImplementationOnce((_o, cb) => cb({ didCancel: true }));
    await app.press('Upload');
    await app.press('Take a photo');
    expect(app.see('No photo added')).toBe(true);

    camera.mockImplementationOnce((_o, cb) => cb({ errorCode: 'permission', errorMessage: 'Camera permission is off' }));
    await app.wait(5000);
    await app.press('Upload');
    await app.press('Take a photo');
    expect(app.see('Camera permission is off')).toBe(true);

    camera.mockImplementationOnce(() => { throw new Error('native module missing'); });
    await app.wait(5000);
    await app.press('Upload');
    await app.press('Take a photo');
    expect(app.see("Photo upload isn't wired into this build yet")).toBe(true);

    expect(app.see('3 of 3 uploaded')).toBe(false); // nothing was added
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
    await app.unmount();
  });
});
