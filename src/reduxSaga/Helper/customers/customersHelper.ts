/** Customer list helpers. */
import { CustomerListItem } from '../../TypeRequest/customers/customersTypes';
import { CustomerFile } from '../../TypeRequest/onboarding';
import { targetForScreen } from '../onboarding/onboardingHelper';

/** Card tap opens the card's `screen`, with the center / group ids from the customer's file. */
export const targetForCustomer = (item: CustomerListItem, file: CustomerFile) => targetForScreen(item.screen, file);

export const hasMoreCustomers = (nextCursor: number | null) => nextCursor !== null;
