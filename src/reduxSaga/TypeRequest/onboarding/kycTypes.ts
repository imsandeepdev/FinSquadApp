/** Onboarding · Voter ID, PAN and documents (14, 15). */
import { UploadFile } from '../common/apiTypes';
import { CustomerFile } from './customerTypes';

/** 14. Only what changed: a key left out keeps the saved number, pan '' clears it. The PAN follows the file's `fields.pan`. */
export interface KycIdsBody {
  voterId?: string;
  pan?: string;
}

/**
 * 15. A document's `type` exactly as the server sent it (voterFront, PAN, HOUSE_PHOTO, ...): the panel decides the list.
 * GET .../documents/:type/file also serves aadhaarPhoto and livePhoto.
 */
export type DocumentType = string;

// ---------- Responses ----------

export interface OtherKyc {
  voterId: string | null;
  pan: string | null;
  panVerified: boolean;
}

/** accepted / rejected: reviewed by the credit team (reject carries `reason`); expired: too old, a new one is needed. */
export type DocumentStatus = 'missing' | 'uploaded' | 'accepted' | 'rejected' | 'expired';

/** One line of the document list: onboarding (file.documents), a scheme (19) or the loan (file.loanDocuments). */

export interface CustomerDocument {
  type: DocumentType;
  name: string;
  /** What to photograph. */
  note?: string | null;
  category?: string;
  required: boolean;
  /** The Voter ID, asked of every customer. */
  kyc?: boolean;
  /** "JPEG", "PNG", "PDF". */
  formats?: string[];
  maxSizeMb?: number;
  /** Send latitude and longitude with the upload. */
  geoTagged?: boolean;
  status: DocumentStatus;
  /** Why it was rejected. */
  reason?: string | null;
  meta?: string;
  documentId?: number;
  fileName?: string;
  mimeType?: string;
  sizeBytes?: number;
  uploadedAt?: string;
  reviewedBy?: string | null;
  location?: { latitude: number; longitude: number } | null;
}

/** 14: PAN saves even when wrong; panMessage says why, else null. */
export interface KycIdsResponse extends CustomerFile {
  panMessage: string | null;
}

export interface DocumentUploadArgs {
  type: DocumentType;
  file: UploadFile;
  /** Sent when the document is geoTagged. */
  latitude?: number;
  longitude?: number;
}
