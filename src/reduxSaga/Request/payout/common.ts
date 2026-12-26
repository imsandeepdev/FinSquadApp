/** Shared by the payoutApi parts. */
import { CoApplicant } from '../../TypeRequest/payout';
import { apiRequest } from '../common/apiRequest';

export type CoApplicantAnswer = { coApplicant: CoApplicant };

export interface Spot {
  latitude?: number;
  longitude?: number;
  isMockLocation?: boolean;
}

export const post = <T>(url: string, body?: unknown) => apiRequest<T>({ url, method: 'POST', body });
