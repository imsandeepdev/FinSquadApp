/** Store access for stages 2 to 6 (income, application, center, group, confirmation), like useOnboarding for stage 1. */
import { useCallback } from 'react';
import { callState } from '../../reduxSaga/Slice/apiStatus';
import { CenterApiKey } from '../../reduxSaga/Slice/centerSlice';
import { GroupApiKey } from '../../reduxSaga/Slice/groupSlice';
import { LoanApiKey } from '../../reduxSaga/Slice/loanSlice';
import { useAppDispatch, useAppSelector } from '../../reduxSaga/Store';

/** Income, application and confirmation of the open customer (onboarding.file). */
export const useLoan = () => {
  const dispatch = useAppDispatch();
  const file = useAppSelector(s => s.onboarding.file);
  const loan = useAppSelector(s => s.loan);
  const call = useCallback((key: LoanApiKey) => callState(loan.status, key), [loan.status]);
  return { dispatch, file, loan, call };
};

export const useCenterApi = () => {
  const dispatch = useAppDispatch();
  const file = useAppSelector(s => s.onboarding.file);
  const center = useAppSelector(s => s.center);
  const call = useCallback((key: CenterApiKey) => callState(center.status, key), [center.status]);
  return { dispatch, file, center, call };
};

export const useGroupApi = () => {
  const dispatch = useAppDispatch();
  const file = useAppSelector(s => s.onboarding.file);
  const group = useAppSelector(s => s.group);
  const call = useCallback((key: GroupApiKey) => callState(group.status, key), [group.status]);
  return { dispatch, file, group, call };
};
