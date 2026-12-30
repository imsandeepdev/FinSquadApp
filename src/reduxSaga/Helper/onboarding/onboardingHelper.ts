/** Onboarding helpers: next screen, photo view source, step results, file checks. */
import { MFI_ROUTES } from '../../../common/utils/const';
import { ENDPOINTS, getAuthToken } from '../../Config';
import { buildUrl } from '../../Request/common/apiRequest';
import { ApiError, UploadFile } from '../../TypeRequest/common/apiTypes';
import { hasCode } from '../common/apiHelper';
import { AadhaarPerson, CustomerFile, DocumentType } from '../../TypeRequest/onboarding';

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

export interface NavTarget {
  route: string;
  params?: object;
}

/** A server screen name to a route with the params that screen needs, taken from the open customer's file. */
export const targetForScreen = (screen: string | null | undefined, file: CustomerFile | null | undefined): NavTarget => {
  if (screen === 'CENTER') return { route: MFI_ROUTES.CENTERS, params: { pick: true } };
  if (screen === 'GROUP') {
    if (file?.group?.id) return { route: MFI_ROUTES.GROUP, params: { groupId: file.group.id } };
    if (file?.center?.id) return { route: MFI_ROUTES.CENTER_DETAIL, params: { centerId: file.center.id } };
  }
  if (screen === 'PRE_DISBURSEMENT' && file) return { route: MFI_ROUTES.PRE_DISBURSEMENT, params: { customerId: file.customer.id } };
  if (screen === 'LOAN_ACCOUNT') {
    return file?.loanAccountId ? { route: MFI_ROUTES.LOAN_ACCOUNT, params: { loanId: file.loanAccountId } } : { route: MFI_ROUTES.APPLICATION_STATUS };
  }
  // The repaid loan of 75 / 76 is in nextAction (the file's own loanAccountId is null once the loan closed).
  if (screen === 'REPEAT_LOAN') {
    const loanId = file?.nextAction?.loanAccountId;
    return loanId ? { route: MFI_ROUTES.REPEAT_LOAN, params: { loanId } } : { route: MFI_ROUTES.CUSTOMER_ONBOARDING, params: { customerId: file?.customer.id } };
  }
  const route = routeForScreen(screen);
  if (route === MFI_ROUTES.NEW_CUSTOMER) return { route, params: { edit: true } };
  if (route === MFI_ROUTES.CUSTOMER_ONBOARDING && file) return { route, params: { customerId: file.customer.id } };
  return { route };
};

/** The application went to credit (Submitted, Sanctioned, ...): income, form and documents can no longer change. A sent-back one is a Draft again. */
export const applicationLocked = (file: CustomerFile | null | undefined) => !!file?.application && file.application.status !== 'Draft';

/** The application left the agent: with the credit team, or decided. */
export const withCreditTeam = (file: CustomerFile | null | undefined) => !!file?.decision || applicationLocked(file);

/**
 * Where to go after a save: the file's nextAction. A sent-back application (credit's reason and what to fix) and a declined one
 * (a new loan starts only on the agent's tap) open the status first, and with no next action the status or the customer's file says why.
 */
export const nextTarget = (file: CustomerFile | null | undefined): NavTarget => {
  const screen = file?.nextAction?.screen;
  const sentBack = file?.decision?.outcome === 'SENT_BACK' && screen === 'LOAN_CONFIRMATION';
  const declined = file?.decision?.outcome === 'DECLINED' && screen === 'CREDIT_CHECK';
  if (sentBack || declined || (!screen && withCreditTeam(file))) return { route: MFI_ROUTES.APPLICATION_STATUS };
  return targetForScreen(screen, file);
};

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

/** routeForError with the params the screen needs. */
export const targetForError = (error: ApiError | null | undefined, file: CustomerFile | null | undefined): NavTarget | null => {
  const route = routeForError(error);
  if (!route) return null;
  // 16's 409 REPEAT_LOAN names the repaid loan next to the screen.
  const repaid = (error?.data as { loanAccountId?: unknown } | undefined)?.loanAccountId;
  if (error?.screen === 'REPEAT_LOAN' && typeof repaid === 'number') return { route: MFI_ROUTES.REPEAT_LOAN, params: { loanId: repaid } };
  return error?.screen ? targetForScreen(error.screen, file) : route === MFI_ROUTES.NEW_CUSTOMER ? targetForScreen('NEW_CUSTOMER', file) : { route };
};

/**
 * The message to show under a form field after a refused save. The server's `fields` first. Else by code only (a message's words
 * are not a contract: "a different mobile or PAN" named both and neither): DUPLICATE_VOTER_ID is the Voter ID; DUPLICATE_LEAD is the
 * mobile or the PAN, so a field only when just one of the two was sent. `sent` is the body of the failed call.
 * Empty = no single input is at fault: the screen shows the message as a whole (SaveError).
 */
export const errorFields = (error: ApiError | null | undefined, sent: object): Record<string, string> => {
  if (!error) return {};
  if (error.fields) return error.fields;
  const has = (key: string) => !!(sent as Record<string, unknown>)[key];
  const identity = ['mobile', 'pan'].filter(has);
  const key = hasCode(error, 'DUPLICATE_VOTER_ID') && has('voterId') ? 'voterId' : hasCode(error, 'DUPLICATE_LEAD') && identity.length === 1 ? identity[0] : null;
  return key ? { [key]: error.message } : {};
};

/**
 * 5's IDENTITY_MISMATCH: this agent already has the customer, with another mobile or PAN ("lead #6"). The id of that file, to open it:
 * from the body when the server sends one, else the number in its sentence; null when neither is there.
 */
export const existingCustomerId = (error: ApiError | null | undefined): number | null => {
  if (!hasCode(error, 'IDENTITY_MISMATCH')) return null;
  const data = (error?.data ?? {}) as Record<string, unknown>;
  const sent = [data.customerId, data.leadId, error?.details?.customerId, error?.details?.leadId].find(v => typeof v === 'number');
  const inText = /#(\d+)/.exec(error?.message ?? '')?.[1];
  return typeof sent === 'number' ? sent : inText ? Number(inText) : null;
};

/** Wrong OTP: API 8 says OTP_INCORRECT, API 10 says OTP_INVALID. Show error.triesLeft or offer Resend. */
export const isWrongOtp = (error: ApiError | null | undefined) => hasCode(error, 'OTP_INCORRECT', 'OTP_INVALID', 'OTP_EXPIRED');

/** Image source for GET .../documents/:type/file (token required): <Image source={documentSource(id, 'voterFront')} />. */
export const documentSource = (customerId: number, type: DocumentType) => ({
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

/** The lines of the Aadhaar card of a new customer (90); a line the card does not have is left out. */
export const aadhaarLines = (person: AadhaarPerson): { label: string; value: string }[] => {
  const a = person.address;
  const lines: [string, string | null | undefined][] = [
    ['Date of birth', person.dobLabel ? `${person.dobLabel}${person.age === null ? '' : ` · age ${person.age}`}` : null],
    ['Gender', person.gender],
    [person.careOf?.relation ?? 'Care of', person.careOf?.name],
    ['Address', [a.house, a.village, a.postOffice, a.district, a.state, a.pin].filter(Boolean).join(', ')],
  ];
  return lines.flatMap(([label, value]) => (value ? [{ label, value }] : []));
};

/** `customer.canEdit` false: another officer brought this customer in. The file is shown, but no button that changes it. Missing (older server) = may edit. */
export const readOnlyFile = (file: CustomerFile | null | undefined) => file?.customer.canEdit === false;
/** What stands in place of those buttons. */
export const readOnlyText = (file: CustomerFile) => `Only ${file.customer.officer} can work on this file.`;
