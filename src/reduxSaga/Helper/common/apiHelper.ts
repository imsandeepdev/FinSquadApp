/** Helpers shared by every module: error normalising and reading. */
import { ApiError, KnownErrorCode } from '../../TypeRequest/common/apiTypes';

const num = (v: unknown) => (typeof v === 'number' ? v : undefined);
const str = (v: unknown) => (typeof v === 'string' ? v : undefined);

/** Builds the ApiError for an HTTP error response body ({ error, code, fields, ...extras }). */
export const errorFromResponse = (status: number, body: unknown): ApiError => {
  const b = body && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const fields = b.fields && typeof b.fields === 'object' ? (b.fields as Record<string, string>) : undefined;
  return {
    status,
    code: str(b.code) ?? `HTTP_${status}`,
    message: str(b.error) ?? str(b.message) ?? (status >= 500 ? 'Server error. Please try again.' : `Request failed (${status})`),
    fields,
    attemptsLeft: num(b.attemptsLeft),
    triesLeft: num(b.triesLeft),
    retryAfterSec: num(b.retryAfterSec),
    screen: str(b.screen),
    details: b.details && typeof b.details === 'object' ? (b.details as Record<string, unknown>) : undefined,
    data: body ?? undefined,
  };
};

/** Turns anything thrown (ApiError, Error, string) into an ApiError. */
export const toApiError = (e: unknown): ApiError => {
  if (e && typeof e === 'object' && 'status' in e && 'code' in e && 'message' in e) return e as ApiError;
  const message = e instanceof Error ? e.message : typeof e === 'string' ? e : 'Something went wrong.';
  return { status: 0, code: 'UNKNOWN', message };
};

/** True for these server codes. */
export const hasCode = (error: ApiError | null | undefined, ...codes: KnownErrorCode[]) => !!error && (codes as string[]).includes(error.code);

/**
 * The session cannot be used any more, send the agent to Login: 401 on a logged-in call (TOKEN_INVALID, SESSION_REVOKED,
 * ACCOUNT_INACTIVE), or 403 DEVICE_SESSION_REQUIRED (a token without a phone cannot save).
 */
export const isSessionError = (error: ApiError) =>
  (error.status === 401 && error.code !== 'INVALID_CREDENTIALS') || error.code === 'DEVICE_SESSION_REQUIRED';

/** The branch or another phone ended the session: the server's sentence stays on Login until the agent logs in. */
export const logoutReason = (error: ApiError) => (hasCode(error, 'DEVICE_CHANGED', 'PHONE_REMOVED', 'AGENT_BLOCKED') ? error.message : undefined);

/** A list the server sends next to the error: 31 `members`, 34 / 35 `checks`, 37 / 38 `errors`. Top level, or nested in `details`. */
export const errorList = <T>(error: ApiError | null | undefined, key: 'members' | 'checks' | 'errors'): T[] => {
  const top = (error?.data as Record<string, unknown> | undefined)?.[key];
  const list = Array.isArray(top) ? top : error?.details?.[key];
  return Array.isArray(list) ? (list as T[]) : [];
};

/** Message to show under one form field after a VALIDATION error. */
export const fieldError = (error: ApiError | null | undefined, field: string) => error?.fields?.[field];

/** DD/MM/YYYY (date pickers) -> YYYY-MM-DD (API dates: 23 meetingAnchorDate, 35 proposedDate); '' when incomplete. */
export const toApiDate = (ddmmyyyy: string) => {
  const [dd, mm, yyyy] = ddmmyyyy.split('/');
  return yyyy && mm && dd ? `${yyyy}-${mm}-${dd}` : '';
};

/** Any server date (YYYY-MM-DD, a timestamp, or already DD/MM/YYYY) -> DD/MM/YYYY, the one format the app's forms use; '' when missing. */
export const fromApiDate = (iso: string | null | undefined) => {
  if (iso && /^\d{2}\/\d{2}\/\d{4}$/.test(iso)) return iso;
  const [yyyy, mm, dd] = (iso ?? '').slice(0, 10).split('-');
  return yyyy && mm && dd ? `${dd}/${mm}/${yyyy}` : '';
};

/** YYYY-MM-DD -> a local Date (picker min / max); undefined when missing. */
export const apiDateToDate = (iso: string | null | undefined) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00`) : undefined);

/** True when there is no response at all (offline / timeout): offer Retry. */
export const isNetworkError = (error: ApiError | null | undefined) => !!error && error.status === 0;
