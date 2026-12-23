/** Customer list: GET /mobile/customers (both tabs). */
import { ApplicationRef } from '../onboarding';

export type CustomerSegment = 'onboarding' | 'applications';
export type ApplicationStatusFilter = 'all' | 'draft' | 'submitted' | 'sentBack' | 'sanctioned';

export interface CustomerListQuery {
  /** Default onboarding. */
  segment?: CustomerSegment;
  /** Applications tab chips only. */
  status?: ApplicationStatusFilter;
  /** Name, mobile, Voter ID, CUS- or APP- number. */
  q?: string;
  /** Max 50. */
  limit?: number;
  /** Next page: the previous response's nextCursor. */
  before?: number;
  /** 1 to 10: the customers waiting in one loan stage (a Home tile); segment and status are not read then. */
  stage?: number;
  /** With stage only. */
  centerId?: number;
}

export interface CustomerChip {
  label: string;
  tone: string;
  icon: string;
}

export interface CustomerListItem {
  id: number;
  customerNo: string;
  name: string;
  mobile: string;
  chip: CustomerChip;
  /** Loan journey step (out of 10), not the 6 onboarding steps. */
  step: number;
  totalSteps: number;
  stage: string;
  /** Screen to open on tap. */
  screen: string;
  amount: number | null;
  product: string;
  score: number | null;
  date: string;
  lastActivityAt: string;
  group: unknown;
  center?: { id: number; name: string } | null;
  application: ApplicationRef | null;
  loanAccountId: number | null;
}

export type ApplicationCounts = Record<ApplicationStatusFilter, number>;

export interface CustomerListResponse {
  items: CustomerListItem[];
  total: number;
  /** null: no more pages. */
  nextCursor: number | null;
  /** Applications tab only. */
  counts?: ApplicationCounts;
  /** With `stage`: the stage over all centers, and the center chips. */
  stage?: { step: number; label: string; count: number };
  centers?: { id: number; name: string; count: number }[];
}
