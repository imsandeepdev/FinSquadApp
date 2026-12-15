/** Onboarding helpers: next screen, photo view source, step results, file checks. */
import { MFI_ROUTES } from '../../utils/const';
import { ENDPOINTS, getAuthToken } from '../Config';
import { buildUrl } from '../Request';
import { ApiError, UploadFile } from '../TypeRequest';
import { hasCode } from './apiHelper';
import { CustomerFile, CustomerLocks, ViewableDocumentType } from '../TypeRequest/onboardingTypes';

type RouteKey = keyof typeof MFI_ROUTES;

/** Server screen name ("AADHAAR_KYC") to the app route; unknown names open the customer's file. */
export const routeForScreen = (screen: string | null | undefined): string =>
  screen && screen in MFI_ROUTES ? MFI_ROUTES[screen as RouteKey] : MFI_ROUTES.CUSTOMER_ONBOARDING;

/** Route to open after a save: the file's nextAction, or the customer's file when onboarding stopped. */
export const nextRoute = (file: CustomerFile | null | undefined) => routeForScreen(file?.nextAction?.screen);

/**
 * Where an error sends the agent back, or null to stay on the screen.
 * STEP_OUT_OF_ORDER carries `screen`; AADHAAR_MISMATCH means fix name / DOB on NEW_CUSTOMER, then Aadhaar OTP again.
 */
export const routeForError = (error: ApiError | null | undefined): string | null => {
  if (!error) return null;
  if (error.screen) return routeForScreen(error.screen);
  return hasCode(error, 'AADHAAR_MISMATCH') ? MFI_ROUTES.NEW_CUSTOMER : null;
};

/** Wrong OTP: API 8 says OTP_INCORRECT, API 10 says OTP_INVALID. Show error.triesLeft or offer Resend. */
export const isWrongOtp = (error: ApiError | null | undefined) => hasCode(error, 'OTP_INCORRECT', 'OTP_INVALID', 'OTP_EXPIRED');

/** Image source for GET .../documents/:type/file (token required): <Image source={documentSource(id, 'voterFront')} />. */
export const documentSource = (customerId: number, type: ViewableDocumentType) => ({
  uri: buildUrl(ENDPOINTS.DOCUMENT_FILE(customerId, type)),
  headers: { Authorization: `Bearer ${getAuthToken() ?? ''}` },
});

/** 11 answers 200 even when the face does not match: show Retake when this is true. */
export const livePhotoNeedsRetake = (file: CustomerFile | null | undefined) =>
  !!file?.livePhoto && (!file.livePhoto.matched || !file.livePhoto.livenessPassed);

/** 16 answers 200 even when not eligible: show creditCheck.title / description. */
export const creditCheckFailed = (file: CustomerFile | null | undefined) => file?.creditCheck?.eligible === false;

/** The server's bureau score, or "No score" for a new-to-credit customer. */
export const creditScoreText = (file: CustomerFile | null | undefined) =>
  file?.creditCheck?.score == null ? 'No score' : String(file.creditCheck.score);

/** True when the field is read-only in the NEW_CUSTOMER form. */
export const isLocked = (file: CustomerFile | null | undefined, lock: keyof CustomerLocks) => !!file?.customer.locked[lock];

export const findDocument = (file: CustomerFile | null | undefined, type: string) =>
  file?.documents.find(d => d.type === type);

/** Narrow an undocumented response (PATCH, DELETE) to a customer file. */
export const isCustomerFile = (data: unknown): data is CustomerFile =>
  !!data && typeof data === 'object' && 'customer' in data && 'steps' in data;

const MIME_BY_EXT: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };

/** react-native-image-picker asset to the { uri, name, type } a FormData upload needs. */
export const toUploadFile = (asset: { uri?: string; fileName?: string; type?: string }, fallbackName = 'photo.jpg'): UploadFile => {
  const uri = asset.uri ?? '';
  const name = asset.fileName || uri.split('/').pop() || fallbackName;
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  return { uri, name, type: asset.type || MIME_BY_EXT[ext] || 'image/jpeg' };
};
