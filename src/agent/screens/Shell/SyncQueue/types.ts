import { IconName } from '../../../../common/components';

export type SyncStatus = 'failed' | 'conflict' | 'pending';

export interface SyncItem {
  id: string;
  status: SyncStatus;
  icon: IconName;
  title: string;
  subtitle: string;
  /** Reason shown under a failed record. */
  note?: string;
  /** A collections batch counts as one row but many records. */
  records: number;
}
