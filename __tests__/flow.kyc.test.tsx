/**
 * Stage 1 KYC screens: Aadhaar is OTP only (no QR anywhere), the Address has no house photo, and every document of
 * Other KYC is uploaded through the shared upload sheet (camera / gallery, errors by toast, never an Alert).
 */
import { Alert } from 'react-native';
import ReactTestRenderer from 'react-test-renderer';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { App, fake, launch, settle } from './helpers/flow';
import { MFI_ROUTES as R } from '../src/common/utils/const';

jest.useFakeTimers();

/** act() that also lets the fake API answer the requests the change started. */
const act = (fn: () => void) => ReactTestRenderer.act(async () => { fn(); await settle(); });
const stuck = (app: App, label: string) => expect(app.press(label)).rejects.toThrow(/disabled/);
const typeOtp = (app: App, value: string) =>
  act(() => app.tree.root.findAll(n => n.props.textContentType === 'oneTimeCode').pop()!.props.onChangeText(value));
/** A control found by its accessibility label ("Remove Voter ID · front"). */
const tap = (app: App, label: string) =>
  act(() => app.tree.root.findAll(n => n.props.accessibilityLabel === label && typeof n.props.onPress === 'function').pop()!.props.onPress({ nativeEvent: {} }));

describe('Aadhaar KYC is OTP only (APIs 9 and 10)', () => {
  test('consent -> number -> Send OTP -> OTP with resend -> verified card -> Take live photo', async () => {
    const app = await launch(R.AADHAAR_KYC);
    for (const qr of ['Scan QR', 'Secure QR', 'Back to QR', 'Use OTP instead', 'offline']) expect(app.see(qr)).toBe(false);
    expect(app.see('Aadhaar consent')).toBe(true);
    expect(app.see('aadhaar-ekyc-v1')).toBe(true); // version from API 6
    expect(app.see('UIDAI OTP')).toBe(false); // not asked before Send OTP
    expect(app.see('Take live photo')).toBe(false); // no photo step before the Aadhaar is verified
    await stuck(app, 'Send OTP'); // 12 valid digits needed
    await app.type('12 digits', fake.AADHAAR);
    await app.press('Send OTP');
    const sent = fake.calls.find(c => c.path.endsWith('/aadhaar/otp'))!;
    expect(sent.body).toEqual({ aadhaarNumber: fake.AADHAAR, consents: [{ type: 'aadhaar_ekyc', version: 'aadhaar-ekyc-v1' }] });
    expect(app.see('UIDAI OTP')).toBe(true);
    expect(app.see('resend 0:30')).toBe(true);
    await stuck(app, 'Verify OTP'); // 6 digits needed

    await typeOtp(app, '111111');
    await app.press('Verify OTP');
    expect(app.see('That OTP is not correct. 2 left.')).toBe(true); // OTP_INVALID with triesLeft

    for (let i = 0; i < 30; i++) await app.wait(1000);
    await app.press('Resend OTP');
    expect(app.see('resend 0:30')).toBe(true);

    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    expect(fake.calls.filter(c => c.path.endsWith('/aadhaar/verify')).pop()!.body).toEqual({ verificationId: 1163, otp: fake.OTP });
    for (const t of ['SUNITA DEVI', '12 Apr 1988', 'Female', 'Ward 6, House 112', 'XXXX XXXX 4821', 'Aadhaar OTP', 'MOCK']) expect(app.see(t)).toBe(true);
    await app.press('Take live photo');
    app.expectRoute(R.FACE_MATCH);
    await app.unmount();
  });

  test('an unknown Aadhaar number shows the server message', async () => {
    const app = await launch(R.AADHAAR_KYC);
    await app.type('12 digits', '499118665246'); // checksum-valid, not in the test data
    await app.press('Send OTP');
    expect(app.see('No Aadhaar found for this number. Check the 12 digits.')).toBe(true);
    expect(app.see('UIDAI OTP')).toBe(false);
    await app.unmount();
  });

  test('a name / DOB mismatch (409 AADHAAR_MISMATCH) opens the customer form to fix it', async () => {
    const app = await launch(R.AADHAAR_KYC, undefined, { customer: { dob: '01/01/1990' } });
    await app.type('12 digits', fake.AADHAAR);
    await app.press('Send OTP');
    await typeOtp(app, fake.OTP);
    await app.press('Verify OTP');
    expect(app.see('Name or date of birth does not match Aadhaar')).toBe(true);
    app.expectRoute(R.NEW_CUSTOMER);
    expect(app.see('Edit customer')).toBe(true);
    await app.unmount();
  });
});

describe('Address (API 13) has no house photo', () => {
  test('pre-filled from Aadhaar; the section is gone and Save & continue only needs the address fields', async () => {
    const app = await launch(R.ADDRESS);
    for (const t of ['House photo', 'Retake', 'Take photo', 'm from']) expect(app.see(t)).toBe(false);
    expect(app.see('From Aadhaar')).toBe(true);
    expect(app.tree.root.findAll(n => n.props.value === 'Lucknow').length).toBeGreaterThan(0); // district from the file
    expect(app.see('Permanent address same as current')).toBe(true);
    await stuck(app, 'Save & continue'); // years and residence are not in the Aadhaar address
    await app.type('Years', '12');
    await app.press('Owned');
    await app.press('Save & continue');
    expect(fake.calls.find(c => c.method === 'PUT' && c.path.endsWith('/address'))!.body).toMatchObject({
      house: 'Ward 6, House 112', village: 'Rampur', postOffice: 'Kothi', pin: '226301', years: 12, residence: 'Owned', sameAsCurrent: true, permanent: null,
    });
    app.expectRoute(R.OTHER_KYC);
    await app.unmount();
  });
});

/** The panel asks for the PAN card too, next to both sides of the Voter ID. */
const askPan = (required: boolean) => () => fake.api().extraDocs.push(fake.doc('PAN', 'PAN Card', { required }));

describe('Other KYC · Voter ID (API 14) and upload sheet (API 15)', () => {
  test('the list is the server’s; Upload -> Take a photo uploads each photo; Run credit check saves the IDs and opens the check', async () => {
    const app = await launch(R.OTHER_KYC, undefined, { setup: askPan(true) });
    expect(app.see('passbook')).toBe(false);
    expect(app.see('0 of 3 uploaded')).toBe(true);
    for (const t of ['Voter ID · front', 'Voter ID · back', 'PAN Card', 'JPEG, PNG or PDF · up to 5 MB']) expect(app.see(t)).toBe(true);
    await app.type('ABC1234567', 'ABC1237731');

    for (const [done, name] of [[1, 'Voter ID · front'], [2, 'Voter ID · back'], [3, 'PAN Card']] as const) {
      await app.press('Upload'); // the helper takes the last one: the PAN first, then back, then front
      expect(app.see('Choose from gallery')).toBe(true);
      await app.press('Take a photo');
      expect(app.see(`${done} of 3 uploaded`)).toBe(true);
      void name;
    }
    expect(launchCamera).toHaveBeenCalledTimes(3);
    expect(fake.calls.filter(c => c.method === 'POST' && /documents\/\w+$/.test(c.path)).map(c => c.path.split('/').pop())).toEqual(['PAN', 'voterBack', 'voterFront']);
    expect(app.tree.root.findAll(n => n.props.source?.uri === 'file:///mock/photo.jpg').length).toBeGreaterThan(0); // thumbnail
    await app.press('Run credit check');
    expect(fake.calls.find(c => c.path.endsWith('/kyc-ids'))!.body).toEqual({ voterId: 'ABC1237731' }); // no PAN change: key left out
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });

  test('a removed required document gates the primary and says which one; Replace opens the sheet with Remove', async () => {
    const app = await launch(R.OTHER_KYC, undefined, { stage: 'kyc', setup: askPan(false) }); // Voter ID and both photos on file, the PAN card is optional
    expect(app.see('2 of 3 uploaded')).toBe(true);
    await tap(app, 'Remove Voter ID · back');
    expect(fake.calls.some(c => c.method === 'DELETE' && c.path.endsWith('/documents/voterBack'))).toBe(true);
    expect(app.see('1 of 3 uploaded')).toBe(true);
    await stuck(app, 'Run credit check');
    expect(app.see('Still needed: Voter ID · back')).toBe(true);

    await tap(app, 'Replace Voter ID · front'); // replacing opens the sheet, with Remove for a file that exists
    expect(app.see('Upload Voter ID · front')).toBe(true);
    expect(app.see('Delete the uploaded file')).toBe(true);
    await app.press('Choose from gallery');
    expect(launchImageLibrary).toHaveBeenCalledTimes(1);

    await app.press('Upload'); // two Upload buttons (back, PAN): the helper takes the last one, the PAN
    await app.press('Take a photo');
    expect(app.see('2 of 3 uploaded')).toBe(true);
    await stuck(app, 'Run credit check');
    await app.press('Upload');
    await app.press('Take a photo');
    expect(app.see('3 of 3 uploaded')).toBe(true);
    expect(app.see('Still needed')).toBe(false);
    await app.press('Run credit check');
    app.expectRoute(R.CREDIT_CHECK);
    await app.unmount();
  });

  test('a Voter ID of another customer (409 DUPLICATE_VOTER_ID) is told and the screen stays', async () => {
    const app = await launch(R.OTHER_KYC, undefined, { stage: 'kyc' });
    await app.type('ABC1234567', 'ABC1111111');
    await app.press('Run credit check');
    expect(app.see('This Voter ID belongs to another customer')).toBe(true);
    app.expectRoute(R.OTHER_KYC);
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
    expect(app.see("Upload isn't wired into this build yet")).toBe(true);

    expect(app.see('3 of 3 uploaded')).toBe(false); // nothing was added
    expect(alert).not.toHaveBeenCalled();
    alert.mockRestore();
    await app.unmount();
  });
});
