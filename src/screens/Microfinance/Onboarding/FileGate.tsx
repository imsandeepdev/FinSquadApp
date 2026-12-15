import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Callout, EmptyState, ScreenLayout, SkeletonList } from '../../../components';
import { TABS, goToTab } from '../const';
import { ApiError } from '../../../reduxSaga/TypeRequest';

interface Props {
  title: string;
  loading?: boolean;
  error?: ApiError | null;
  onRetry?: () => void;
}

/** Shown by an onboarding screen while it has no customer file: loading, failed (Retry), or none opened. */
const FileGate: React.FC<Props> = ({ title, loading, error, onRetry }) => {
  const navigation = useNavigation<any>();
  return (
    <ScreenLayout title={title}>
      {loading ? (
        <SkeletonList count={4} />
      ) : error ? (
        <Callout
          tone={error.status === 0 ? 'warning' : 'danger'}
          icon={error.status === 0 ? 'wifiOff' : 'xCircle'}
          title="Could not load the customer"
          description={error.message}
          action={onRetry ? { label: 'Retry', onPress: onRetry } : undefined}
        />
      ) : (
        <EmptyState
          icon="users"
          title="No customer open"
          description="Open a customer from the list, or add a new one."
          action={{ label: 'Go to customers', onPress: () => goToTab(navigation, TABS.CUSTOMERS) }}
        />
      )}
    </ScreenLayout>
  );
};

export default FileGate;
