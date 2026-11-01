import { StatusChipProps } from '../../../../components/StatusChip';

export type Segment = 'onboarding' | 'applications';
export type AppFilter = 'all' | 'draft' | 'submitted' | 'sentBack' | 'sanctioned';

interface RowBase {
  key: string;
  name: string;
  chip: StatusChipProps;
  step: number;
  /** Lowercase text the search / list matches against. */
  search: string;
  route: string;
  params?: object;
}

export interface OnboardingRow extends RowBase {
  /** Raw mobile, always shown through maskMobile(). */
  mobile: string;
  id: string;
  amount?: number;
  /** Product name, or a status text when there is no amount yet. */
  product: string;
  /** null = "No score" (bureau not run yet). */
  score: number | null;
  stage: string;
  date: string;
}

export interface ApplicationRow extends RowBase {
  appId: string;
  group: string;
  amount: number;
  filter: Exclude<AppFilter, 'all'>;
  /** What happens next / who has it. */
  next: string;
}
