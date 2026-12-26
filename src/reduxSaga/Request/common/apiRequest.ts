/** The one function every API call goes through. Resolves with the parsed body or throws an ApiError. */
import { API_TIMEOUT_MS, BASE_URL, DEMO_GATE_URL, getAuthToken } from '../../Config';
import { errorFromResponse } from '../../Helper/common/apiHelper';
import { ApiError, ApiRequestConfig, DownloadedFile, QueryParams, UploadFile } from '../../TypeRequest/common/apiTypes';

export const buildUrl = (url: string, params?: QueryParams) => {
  const full = /^https?:\/\//.test(url) ? url : `${BASE_URL}${url}`;
  const query = Object.entries(params ?? {})
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return query ? `${full}${full.includes('?') ? '&' : '?'}${query}` : full;
};

/** Dates inside the server's sentences ("Valid till 2027-01-19") as DD/MM/YYYY, like the rest of the app. Date fields have no space and stay. */
const datesInText = (_key: string, v: unknown) => (typeof v === 'string' && v.includes(' ') ? v.replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1') : v);

const parseBody = async (res: Response): Promise<unknown> => {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text, datesInText);
  } catch {
    return text;
  }
};

const readFile = async (res: Response): Promise<DownloadedFile> => {
  const blob = await res.blob();
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  const type = (res.headers?.get('Content-Type') || blob.type || 'application/octet-stream').split(';')[0].trim();
  return { base64: dataUrl.slice(dataUrl.indexOf(',') + 1), type };
};

/** multipart/form-data for the photo APIs; undefined values are left out. */
export const fileForm = (file: UploadFile | undefined, extra: Record<string, string | number | boolean | undefined> = {}) => {
  const form = new FormData();
  // React Native's FormData takes { uri, name, type } for a file part.
  if (file) form.append('file', file as unknown as Blob);
  Object.entries(extra).forEach(([k, v]) => v !== undefined && form.append(k, String(v)));
  return form;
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
  file,
}: ApiRequestConfig): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const bearer = token ?? (auth ? getAuthToken() : null);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const send = () =>
    fetch(buildUrl(url, params), {
      method,
      headers: {
        Accept: file ? '*/*' : 'application/json',
        // Photo APIs: FormData sets its own multipart boundary, so no Content-Type here.
        ...(isForm ? {} : { 'Content-Type': 'application/json' }),
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
      signal: controller.signal,
    });

  const read = (res: Response) => (file && res.ok ? readFile(res) : parseBody(res));

  try {
    let res: Response;
    let data: unknown;
    try {
      res = await send();
      data = await read(res);
      // The demo gate answers in plain text (the API always sends JSON), before the API runs: a retry never saves twice.
      if (DEMO_GATE_URL && res.status === 403 && typeof data === 'string') {
        await fetch(DEMO_GATE_URL, { signal: controller.signal });
        res = await send();
        data = await read(res);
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
