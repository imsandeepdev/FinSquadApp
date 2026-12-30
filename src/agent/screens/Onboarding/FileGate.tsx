import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { AppButton, Callout, EmptyState, ScreenLayout, SkeletonList } from '../../../common/components';
import { TABS, goToTab } from '../const';
import { isNetworkError } from '../../../reduxSaga/Helper/common/apiHelper';
import { ApiError } from '../../../reduxSaga/TypeRequest/common/apiTypes';

interface Props {
  title: string;
  loading?: boolean;
  error?: ApiError | null;
  onRetry?: () => void;
  /** Title of the error callout (default "Could not load the customer"). */
  errorTitle?: string;
  /** Replaces Retry when the error names the step to finish first (STEP_OUT_OF_ORDER `screen`). */
  fix?: { label: string; onPress: () => void };
  /** A second way out besides Retry. */
  other?: { label: string; onPress: () => void; loading?: boolean };
}

/** Shown by an onboarding or loan-stage screen while its data is missing: loading, failed (Retry), or no customer opened. */
const FileGate: React.FC<Props> = ({ title, loading, error, onRetry, errorTitle = 'Could not load the customer', fix, other }) => {
  const navigation = useNavigation<any>();
  return (
    <ScreenLayout title={title}>
      {loading ? (
        <SkeletonList count={4} />
      ) : error ? (
        <Callout
          tone={isNetworkError(error) ? 'warning' : 'danger'}
          icon={isNetworkError(error) ? 'wifiOff' : 'xCircle'}
          title={errorTitle}
          description={error.message}
          action={fix ?? (onRetry ? { label: 'Retry', onPress: onRetry } : undefined)}>
          {other ? <AppButton size="sm" variant="ghost" title={other.label} loading={other.loading} disabled={other.loading} onPress={other.onPress} /> : null}
        </Callout>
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
