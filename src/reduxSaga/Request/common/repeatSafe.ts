/**
 * The nine saves that can be sent again without saving twice (5, 12 to 15, 18, 23, 33, 34; 25 Dec 2026).
 * Each record gets an `Idempotency-Key`, made once on the phone. No answer came (no network, 5xx): the same record sent again
 * carries the SAME key, and the server answers `{ repeated: true, id }` when the first one had been saved. A changed record is a
 * new record with a new key. 12, 13, 14 and 18 also say which version of the form the phone had (`X-Base-Version`), so a change
 * made by someone else meanwhile is not overwritten (409 VERSION_CONFLICT).
 */
import { keepPending, loadPending } from '../../Config';
import { toApiError } from '../../Helper/common/apiHelper';
import { ApiError } from '../../TypeRequest/common/apiTypes';

interface Kept {
  key: string;
  /** Of the body that was sent: a number, never the body itself. */
  hash: string;
}

const kept = new Map<string, Kept>();
const storeKey = (slot: string) => `idem.${slot}`;

const hashOf = (body: unknown) => {
  const text = JSON.stringify(body) ?? '';
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `${text.length}.${h >>> 0}`;
};

/** 8 to 64 letters, digits and "-". Only has to differ from the phone's other records; it is not a secret. */
export const newRecordKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 14).padEnd(10, '0')}`;

const keyFor = async (slot: string, body: unknown) => {
  const hash = hashOf(body);
  const last = kept.get(slot) ?? (await loadPending<Kept>(storeKey(slot)).catch(() => null));
  if (last?.hash === hash) return last.key;
  const fresh = { key: newRecordKey(), hash };
  kept.set(slot, fresh);
  // Kept across a restart: the app may be closed before the answer comes.
  await keepPending(storeKey(slot), fresh).catch(() => undefined);
  return fresh.key;
};

const forget = async (slot: string) => {
  kept.delete(slot);
  await keepPending(storeKey(slot), null).catch(() => undefined);
};

/** No answer, or "later": the record may be saved already, so the next try must carry the same key. */
const maybeSaved = (e: ApiError) => e.status === 0 || e.status === 401 || e.status === 429 || e.status >= 500 || e.code === 'REQUEST_IN_PROGRESS';

/**
 * `slot`: what is being saved ("address.1649"); one record waits per slot. `body`: what tells one record from the next
 * (for a photo: its type and file). `send` gets the headers to add.
 */
export async function repeatSafe<T>(slot: string, body: unknown, send: (headers: Record<string, string>) => Promise<T>, baseVersion?: string | null): Promise<T> {
  const key = await keyFor(slot, body);
  try {
    const res = await send({ 'Idempotency-Key': key, ...(baseVersion ? { 'X-Base-Version': baseVersion } : {}) });
    await forget(slot);
    return res;
  } catch (e) {
    if (!maybeSaved(toApiError(e))) await forget(slot);
    throw e;
  }
}

/** 200 `{ repeated: true, id }`: saved before, the answer was lost. It carries no customer file, center or group: read that again by `id`. */
export interface Repeated {
  repeated: true;
  id: number;
  /** 5: this mobile was a customer already and the form just sent was not used. */
  resumed?: boolean;
  version?: string;
}
export const wasRepeated = (res: unknown): res is Repeated =>
  !!res && typeof res === 'object' && (res as Repeated).repeated === true && typeof (res as Repeated).id === 'number';

/** The answer itself, or what `read` gets by the id of a repeated one. */
export const orReadAgain = async <T>(res: T | Repeated, read: (id: number) => Promise<T>): Promise<T> => (wasRepeated(res) ? read(res.id) : (res as T));

// ---------- X-Base-Version: the version of a form as it was when the agent opened it ----------

export type VersionedForm = 'personal' | 'address' | 'ids' | 'income';
const opened = new Map<string, string>();

/** Called when a form opens (and by "Keep mine" after a conflict, with the server's new version). */
export const formOpened = (customerId: number, form: VersionedForm, version: string | null | undefined) => {
  if (version) opened.set(`${customerId}.${form}`, version);
  else opened.delete(`${customerId}.${form}`);
};
export const baseVersion = (customerId: number, form: VersionedForm) => opened.get(`${customerId}.${form}`);
