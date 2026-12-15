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
  | 'NETWORK' | 'TIMEOUT' | 'UNKNOWN' | 'NO_CUSTOMER' | 'NO_AADHAAR_OTP' | 'NO_CHANGE_TOKEN';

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
