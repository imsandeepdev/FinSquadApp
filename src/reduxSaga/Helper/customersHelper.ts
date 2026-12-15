/** Customer list helpers. */
import { CustomerListItem } from '../TypeRequest/customersTypes';
import { routeForScreen } from './onboardingHelper';

/** Card tap opens the card's `screen`. */
export const routeForCustomer = (item: CustomerListItem) => routeForScreen(item.screen);

export const hasMoreCustomers = (nextCursor: number | null) => nextCursor !== null;
