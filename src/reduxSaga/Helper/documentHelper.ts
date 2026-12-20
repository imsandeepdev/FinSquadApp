/** Document list helpers (15): what each status shows, what is still missing, and the file check before an upload. */
import { CustomerDocument } from '../TypeRequest/onboardingTypes';

/** On file and not refused: uploaded (not reviewed yet) or accepted. */
export const documentGiven = (d: CustomerDocument) => d.status === 'uploaded' || d.status === 'accepted';

/** Required documents that are missing, rejected or too old: they stop the credit check (onboarding) or the confirmation (loan). */
export const missingDocuments = (docs: CustomerDocument[] | null | undefined) => (docs ?? []).filter(d => d.required && !documentGiven(d));

const listOf = (items: string[]) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} or ${items[items.length - 1]}` : items[0] ?? '');

/** "JPEG, PNG or PDF · up to 5 MB". */
export const formatsLine = (d: CustomerDocument) =>
  [d.formats?.length ? listOf(d.formats) : null, d.maxSizeMb ? `up to ${d.maxSizeMb} MB` : null].filter(Boolean).join(' · ');

export const fileSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

const whenOf = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** The line under the name: file details once given, the reason when rejected, otherwise what to photograph. */
export const documentLine = (d: CustomerDocument): string => {
  if (documentGiven(d)) {
    return [d.fileName, d.sizeBytes ? fileSize(d.sizeBytes) : null, d.uploadedAt ? whenOf(d.uploadedAt) : null].filter(Boolean).join(' · ') || 'Uploaded';
  }
  if (d.status === 'rejected') return d.reason || 'Rejected. Upload a new one.';
  if (d.status === 'expired') return 'Too old now. Upload a new one.';
  return [d.note ?? d.meta, formatsLine(d)].filter(Boolean).join(' · ') || (d.required ? 'Required' : 'Optional');
};

const FORMAT_MIME: Record<string, string[]> = { JPEG: ['image/jpeg', 'image/jpg'], PNG: ['image/png'], PDF: ['application/pdf'] };

/** Why a picked file would be refused (FILE_TYPE_INVALID, FILE_TOO_LARGE), or null. Unknown type / size: let the server decide. */
export const fileProblem = (file: { type?: string; fileSize?: number }, d: CustomerDocument): string | null => {
  const allowed = (d.formats ?? []).flatMap(f => FORMAT_MIME[f.toUpperCase()] ?? []);
  if (file.type && allowed.length && !allowed.includes(file.type.toLowerCase())) return `${d.name} must be ${listOf(d.formats!)}. Take the photo again.`;
  if (file.fileSize && d.maxSizeMb && file.fileSize > d.maxSizeMb * 1024 * 1024) return `${d.name} can be up to ${d.maxSizeMb} MB. Take the photo again.`;
  return null;
};
