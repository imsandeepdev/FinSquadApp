/** After credit's approval: 40 customer's loans, 47 to 57 payout papers, 58 payouts. */
import { customerLoansApi } from './customerLoansApi';
import { papersApi } from './papersApi';
import { declarationApi } from './declarationApi';
import { payoutsApi } from './payoutsApi';

export const payoutApi = { ...customerLoansApi, ...papersApi, ...declarationApi, ...payoutsApi };
