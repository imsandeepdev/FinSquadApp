import { StatusChipProps } from '../../../../common/components/StatusChip';

export interface WorkRow {
  name: string;
  /** APP- / CUS- id, or a center code for group rows. */
  ref: string;
  /** Raw mobile, only used by the search box. */
  mobile?: string;
  /** Center code, matched against the center chips. */
  center: string;
  /** Second line, e.g. "Laxmi JLG-2 · Step 7 of 10". */
  sub: string;
  /** Loan stage (1-based): the segment ring around the avatar. */
  step: number;
  /** Who the row is waiting on. */
  chip: Pick<StatusChipProps, 'label' | 'tone' | 'icon'>;
  age: string;
  /** Navigation target when the row is tapped. */
  route: string;
  params?: object;
}

export interface Worklist {
  title: string;
  unit: string;
  rows: WorkRow[];
}
