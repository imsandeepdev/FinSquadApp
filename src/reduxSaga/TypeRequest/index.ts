/** Types shared by every module of the API layer. Module types live next to this file (authTypes.ts, ...). */
import { PayloadAction } from '@reduxjs/toolkit';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface ApiRequestConfig {
  url: string;
  method?: HttpMethod;
  /** JSON body, or FormData for photo uploads. */
  body?: unknown;
  params?: QueryParams;
  headers?: Record<string, string>;
  /** Defaults to true: sends the saved login token. */
  auth?: boolean;
  /** Sends this token instead of the saved one (password change uses the changeToken). */
  token?: string;
  timeoutMs?: number;
}

/** Every code in the doc's error tables, plus the client's own (NETWORK, TIMEOUT, ...). The server may add more. */
export type KnownErrorCode =
  | 'TOKEN_INVALID' | 'TOKEN_MISSING' | 'SESSION_REVOKED' | 'VALIDATION'
  | 'INVALID_CREDENTIALS' | 'AGENTS_ONLY' | 'KYC_PENDING' | 'KYC_REJECTED' | 'RATE_LIMITED'
  | 'PINCODE_UNKNOWN' | 'DUPLICATE_LEAD' | 'LOAN_TYPE_MISMATCH' | 'LEAD_BLOCKED'
  | 'OTP_COOLDOWN' | 'OTP_LIMIT' | 'OTP_INCORRECT' | 'OTP_EXPIRED' | 'OTP_LOCKED' | 'OTP_INVALID'
  | 'CONSENT_REQUIRED' | 'CONSENT_VERSION_STALE'
  | 'AADHAAR_INVALID' | 'AADHAAR_NOT_FOUND' | 'AADHAAR_MOBILE_NOT_LINKED' | 'AADHAAR_MISMATCH' | 'KYC_ATTEMPT_LIMIT'
  | 'FILE_REQUIRED' | 'FILE_TYPE_INVALID' | 'FILE_TOO_LARGE' | 'DUPLICATE_VOTER_ID'
  | 'STEP_OUT_OF_ORDER' | 'APPLICATION_STARTED' | 'IDENTITY_LOCKED' | 'VENDOR_UNAVAILABLE'
  // Also in the server's OpenAPI (/mobile-docs), not in the PDF's table
  | 'NO_PRODUCT' | 'ACCOUNT_INACTIVE' | 'FORBIDDEN' | 'INVALID_FILTER' | 'NOT_YOUR_LEAD' | 'LEAD_EXPIRED' | 'LEAD_NOT_FOUND'
  | 'CUSTOMER_NOT_FOUND' | 'ALREADY_VERIFIED' | 'VERIFICATION_NOT_FOUND' | 'VERIFICATION_NOT_PENDING' | 'IDENTITY_MISMATCH'
  | 'FIELD_NOT_EDITABLE' | 'DOCUMENT_TYPE_UNKNOWN' | 'DOCUMENT_NOT_FOUND' | 'DOCUMENT_REVIEWED' | 'VENDOR_TIMEOUT' | 'CONSENT_EXPIRED' | 'REJECT_COOLOFF'
  // Income, application, center, group, confirmation (17 to 39)
  | 'NOT_LEAD_OWNER' | 'DEVICE_SESSION_REQUIRED' | 'BUREAU_STALE' | 'APPLICATION_SUBMITTED' | 'STATE_CHANGED'
  | 'MOCK_LOCATION' | 'NO_BRANCH' | 'NOT_MICROFINANCE_AGENT' | 'CENTER_NAME_TAKEN' | 'CENTER_NOT_FOUND'
  | 'NOT_CENTER_OFFICER' | 'CENTER_IN_USE' | 'CENTER_OTHER_BRANCH' | 'CENTER_INACTIVE' | 'FREQUENCY_MISMATCH'
  | 'GROUP_NAME_TAKEN' | 'GROUP_NOT_FOUND' | 'GROUP_LOCKED' | 'GROUP_SIZE' | 'GROUP_NOT_READY'
  | 'MEMBER_NOT_READY' | 'MEMBER_IN_OTHER_GROUP' | 'MEMBER_OTHER_CENTER' | 'MEMBER_OTHER_BRANCH' | 'MEMBER_NOT_FOUND'
  | 'CGT_TOO_SHORT' | 'CGT_LOCATION_MISMATCH' | 'CGT_ORDER' | 'CGT_SAME_DAY' | 'CGT_COMPLETE'
  | 'GRT_ATTEMPTS_EXHAUSTED' | 'GRT_RETRY_TOO_SOON' | 'GRT_WINDOW_EXPIRED' | 'SUBMIT_BLOCKED'
  | 'NETWORK' | 'TIMEOUT' | 'UNKNOWN' | 'NO_CUSTOMER' | 'NO_AADHAAR_OTP' | 'NO_CHANGE_TOKEN' | 'NO_GROUP' | 'NO_CENTER';

/**
 * Every failure, network or server, in one shape. The server sends { error, code, fields?, ...extras }.
 * status 0 = no response (code NETWORK or TIMEOUT).
 */
export interface ApiError {
  status: number;
  /** Server code to branch on (VALIDATION, OTP_INCORRECT, ...). */
  code: KnownErrorCode | (string & {});
  /** Text to show the user (the server's `error`). */
  message: string;
  /** VALIDATION: message per form field. */
  fields?: Record<string, string>;
  /** Login 401 INVALID_CREDENTIALS. */
  attemptsLeft?: number;
  /** OTP_INCORRECT / OTP_INVALID. */
  triesLeft?: number;
  /** RATE_LIMITED / OTP_COOLDOWN countdown. */
  retryAfterSec?: number;
  /** STEP_OUT_OF_ORDER / AADHAAR_MISMATCH: the screen to send the agent back to. */
  screen?: string;
  /** Extra detail, when the server nests it. 31 `members`, 34 `checks` and 37 / 38 `errors` come at the top level: read them with errorList(). */
  details?: Record<string, unknown>;
  /** The raw error body. */
  data?: unknown;
}

/** Loading / error of one API call, kept per call in each module slice's `status`. */
export interface CallState {
  loading: boolean;
  error: ApiError | null;
}

export type StatusMap<K extends string> = Partial<Record<K, CallState>>;

/** Optional callbacks a screen passes with a request action, e.g. to navigate after a save. */
export interface ApiCallbacks<R = unknown> {
  onSuccess?: (data: R) => void;
  onError?: (error: ApiError) => void;
}

/** A request action: the call's arguments in payload, the screen's callbacks in meta. */
export type ApiRequestAction<P, R = unknown> = PayloadAction<P, string, ApiCallbacks<R> | undefined>;

/** File picked from the camera or gallery, as React Native's FormData expects it. */
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}
