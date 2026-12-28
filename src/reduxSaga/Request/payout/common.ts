/** Shared by the payoutApi parts. */
import { apiRequest } from '../common/apiRequest';

export interface Spot {
  latitude?: number;
  longitude?: number;
  isMockLocation?: boolean;
}

export const post = <T>(url: string, body?: unknown) => apiRequest<T>({ url, method: 'POST', body });
