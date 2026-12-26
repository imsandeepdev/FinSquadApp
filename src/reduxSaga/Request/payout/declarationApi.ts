/** Payout · center declaration (56, 57). */
import { ENDPOINTS } from '../../Config';
import { CenterDeclaration, DeclarationBody } from '../../TypeRequest/payout';
import { apiRequest } from '../common/apiRequest';
import { Spot, post } from './common';

export const declarationApi = {
  /** 56. */
  getDeclaration: (centerId: number) => apiRequest<CenterDeclaration>({ url: ENDPOINTS.CENTER_DECLARATION(centerId) }),
  /** 57. */
  signDeclaration: (centerId: number, body: DeclarationBody & Spot) => post<CenterDeclaration>(ENDPOINTS.CENTER_DECLARATION(centerId), body),
};
