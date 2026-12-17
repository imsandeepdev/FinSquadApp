/** Onboarding helpers: next screen, photo view source, step results, file checks. */
import { MFI_ROUTES } from '../../utils/const';
import { ENDPOINTS, getAuthToken } from '../Config';
import { buildUrl } from '../Request';
import { ApiError, UploadFile } from '../TypeRequest';
import { hasCode } from './apiHelper';
import { CustomerFile, ViewableDocumentType } from '../TypeRequest/onboardingTypes';

type RouteKey = keyof typeof MFI_ROUTES;

/** Server screen names whose app route has another name. */
const SCREEN_ALIASES: Record<string, RouteKey> = {
  CENTER: 'CENTERS',
  LOAN_CONFIRMATION: 'KFS',
  // The group screen needs the group's id, which the hub has from the customer file.
  GROUP: 'APPLICATION_HUB',
};

/** Server screen name ("AADHAAR_KYC") to the app route; unknown names open the customer's file. */
export const routeForScreen = (screen: string | null | undefined): string => {
  const key = screen ? SCREEN_ALIASES[screen] ?? screen : null;
  return key && key in MFI_ROUTES ? MFI_ROUTES[key as RouteKey] : MFI_ROUTES.CUSTOMER_ONBOARDING;
};

/** Route to open after a save: the file's nextAction, or the customer's file when onboarding stopped. */
export const nextRoute = (file: CustomerFile | null | undefined) => routeForScreen(file?.nextAction?.screen);

/**
 * Where an error sends the agent back, or null to stay on the screen.
 * STEP_OUT_OF_ORDER carries `screen`; AADHAAR_MISMATCH means fix name / DOB on NEW_CUSTOMER, then Aadhaar OTP again;
 * BUREAU_STALE means run the credit check again.
 */
export const routeForError = (error: ApiError | null | undefined): string | null => {
  if (!error) return null;
  if (error.screen) return routeForScreen(error.screen);
  if (hasCode(error, 'AADHAAR_MISMATCH')) return MFI_ROUTES.NEW_CUSTOMER;
  // 18: the bureau report is older than 30 days, run the credit check again.
  if (hasCode(error, 'BUREAU_STALE')) return MFI_ROUTES.CREDIT_CHECK;
  // 16: the consent is too old for a bureau pull, take it again.
  if (hasCode(error, 'CONSENT_EXPIRED')) return MFI_ROUTES.CONSENT;
  return null;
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

/** A bureau answer the screen can show; a stored `status: 'Failed'` (bureau down) is not one: run it again. */
export const creditCheckDone = (file: CustomerFile | null | undefined) =>
  !!file?.creditCheck && file.creditCheck.status !== 'Failed' && Array.isArray(file.creditCheck.guardrails);

/** 16 answers 200 even when not eligible: show creditCheck.title / description. */
export const creditCheckFailed = (file: CustomerFile | null | undefined) => creditCheckDone(file) && file?.creditCheck?.eligible === false;

/** A PIN this agent can save: served by the branch (and serviceable when the server says so). */
export const pinProblem = (pin: { servedByBranch: boolean; serviceable?: boolean; notServiceableReason?: string | null; message: string } | null | undefined) =>
  !pin ? null : pin.serviceable === false ? pin.notServiceableReason || pin.message : !pin.servedByBranch ? pin.message : null;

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
