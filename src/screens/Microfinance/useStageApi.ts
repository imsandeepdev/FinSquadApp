/** Store access for the stages after onboarding (income to repayment), like useOnboarding for stage 1. */
import { useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { callState } from '../../reduxSaga/Slice/common/apiStatus';
import { CenterApiKey } from '../../reduxSaga/Slice/center/centerSlice';
import { CollectApiKey } from '../../reduxSaga/Slice/collect/collectSlice';
import { GroupApiKey } from '../../reduxSaga/Slice/group/groupSlice';
import { LoanApiKey } from '../../reduxSaga/Slice/loan/loanSlice';
import { PayoutApiKey, payoutRequests } from '../../reduxSaga/Slice/payout/payoutSlice';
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

export const usePayoutApi = () => {
  const dispatch = useAppDispatch();
  const payout = useAppSelector(s => s.payout);
  const call = useCallback((key: PayoutApiKey) => callState(payout.status, key), [payout.status]);
  return { dispatch, payout, call };
};

/** The payout checklist (47) of one customer, read each time the screen comes into view. */
export const usePapers = (customerId: number) => {
  const { dispatch, payout, call } = usePayoutApi();
  const load = useCallback(() => {
    dispatch(payoutRequests.fetchPapers(customerId));
  }, [dispatch, customerId]);
  useFocusEffect(load);
  const papers = payout.papers?.customerId === customerId ? payout.papers : null;
  return { dispatch, papers, read: call('fetchPapers'), load, call };
};

export const useCollectApi = () => {
  const dispatch = useAppDispatch();
  const collect = useAppSelector(s => s.collect);
  const call = useCallback((key: CollectApiKey) => callState(collect.status, key), [collect.status]);
  return { dispatch, collect, call };
};
