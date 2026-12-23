/** Loan steps of one customer: income (17, 18), loan application (19, 20), loan confirmation (36 to 39). */
import { incomeApi } from './incomeApi';
import { applicationApi } from './applicationApi';
import { confirmationApi } from './confirmationApi';

export const loanApi = { ...incomeApi, ...applicationApi, ...confirmationApi };
