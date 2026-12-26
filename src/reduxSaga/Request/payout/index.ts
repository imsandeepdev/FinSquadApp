/** After credit's approval: 40 customer's loans, 41 to 46 co-applicant, 47 to 57 payout papers, 58 payouts. */
import { customerLoansApi } from './customerLoansApi';
import { coApplicantApi } from './coApplicantApi';
import { papersApi } from './papersApi';
import { declarationApi } from './declarationApi';
import { payoutsApi } from './payoutsApi';

export const payoutApi = { ...customerLoansApi, ...coApplicantApi, ...papersApi, ...declarationApi, ...payoutsApi };
