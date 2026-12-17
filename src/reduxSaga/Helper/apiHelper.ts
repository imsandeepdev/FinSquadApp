/** Helpers shared by every module: error normalising and reading. */
import { ApiError, KnownErrorCode } from '../TypeRequest';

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

/** 401 on a logged-in call (TOKEN_INVALID, SESSION_REVOKED, expired token): send the agent to Login. */
export const isSessionError = (error: ApiError) => error.status === 401 && error.code !== 'INVALID_CREDENTIALS';

/** Message to show under one form field after a VALIDATION error. */
export const fieldError = (error: ApiError | null | undefined, field: string) => error?.fields?.[field];

/** DD/MM/YYYY (date pickers) -> YYYY-MM-DD (API dates: 23 meetingAnchorDate, 35 proposedDate); '' when incomplete. */
export const toApiDate = (ddmmyyyy: string) => {
  const [dd, mm, yyyy] = ddmmyyyy.split('/');
  return yyyy && mm && dd ? `${yyyy}-${mm}-${dd}` : '';
};

/** YYYY-MM-DD -> DD/MM/YYYY for a date picker; '' when missing. */
export const fromApiDate = (iso: string | null | undefined) => {
  const [yyyy, mm, dd] = (iso ?? '').slice(0, 10).split('-');
  return yyyy && mm && dd ? `${dd}/${mm}/${yyyy}` : '';
};

/** YYYY-MM-DD -> a local Date (picker min / max); undefined when missing. */
export const apiDateToDate = (iso: string | null | undefined) => (iso ? new Date(`${iso.slice(0, 10)}T00:00:00`) : undefined);

/** True when there is no response at all (offline / timeout): offer Retry. */
export const isNetworkError = (error: ApiError | null | undefined) => !!error && error.status === 0;
