/** The one function every API call goes through. Resolves with the parsed body or throws an ApiError. */
import { API_TIMEOUT_MS, BASE_URL, DEMO_GATE_URL, getAuthToken } from '../Config';
import { errorFromResponse } from '../Helper/apiHelper';
import { ApiError, ApiRequestConfig, QueryParams } from '../TypeRequest';

export const buildUrl = (url: string, params?: QueryParams) => {
  const full = /^https?:\/\//.test(url) ? url : `${BASE_URL}${url}`;
  const query = Object.entries(params ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return query ? `${full}${full.includes('?') ? '&' : '?'}${query}` : full;
};

const parseBody = async (res: Response): Promise<unknown> => {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export async function apiRequest<T = unknown>({
  url,
  method = 'GET',
  body,
  params,
  headers,
  auth = true,
  token,
  timeoutMs = API_TIMEOUT_MS,
}: ApiRequestConfig): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const bearer = token ?? (auth ? getAuthToken() : null);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const send = () =>
    fetch(buildUrl(url, params), {
      method,
      headers: {
        Accept: 'application/json',
        // Photo APIs: FormData sets its own multipart boundary, so no Content-Type here.
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal: controller.signal,
    });

  try {
    let res: Response;
    let data: unknown;
    try {
      res = await send();
      data = await parseBody(res);
      // The demo gate answers in plain text (the API always sends JSON), before the API runs: a retry never saves twice.
      if (DEMO_GATE_URL && res.status === 403 && typeof data === 'string') {
        await fetch(DEMO_GATE_URL, { signal: controller.signal });
        res = await send();
        data = await parseBody(res);
      }
    } catch (e) {
      const timedOut = (e as Error)?.name === 'AbortError';
      throw {
        status: 0,
        code: timedOut ? 'TIMEOUT' : 'NETWORK',
        message: timedOut ? 'The server is taking too long. Please try again.' : 'No internet connection. Please try again.',
      } as ApiError;
    }

    if (!res.ok) throw errorFromResponse(res.status, data);
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}
