import { useContext, useMemo } from 'react';
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { NavigationContext } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import createSagaMiddleware from 'redux-saga';
import rootSaga from '../Saga';
import auth from '../Slice/auth/authSlice';
import branch from '../Slice/branch/branchSlice';
import center from '../Slice/center/centerSlice';
import collect from '../Slice/collect/collectSlice';
import customers from '../Slice/customers/customersSlice';
import group from '../Slice/group/groupSlice';
import home from '../Slice/home/homeSlice';
import loan from '../Slice/loan/loanSlice';
import master from '../Slice/master/masterSlice';
import onboarding from '../Slice/onboarding/onboardingSlice';
import payout from '../Slice/payout/payoutSlice';

const rootReducer = combineReducers({ auth, master, onboarding, customers, loan, center, group, payout, collect, home, branch });

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: rootReducer,
  // Request actions carry screen callbacks (meta) and FormData files, which are not serializable.
  middleware: getDefault => getDefault({ thunk: false, serializableCheck: false }).concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;

type Screen = { isFocused: () => boolean };
const onlyIfFocused = (screen: Screen, fn: unknown) =>
  typeof fn === 'function' ? (...args: unknown[]) => (screen.isFocused() ? fn(...args) : undefined) : fn;

/**
 * The store's dispatch. In a screen, the callbacks of a request (onSuccess / onError) run only while that screen is still in front:
 * Back pressed during a save, the answer does not move the app elsewhere or show the old screen's message (the slice still keeps it).
 */
export const useAppDispatch = (): AppDispatch => {
  const dispatch = useDispatch<AppDispatch>();
  const screen = useContext(NavigationContext);
  return useMemo(() => {
    if (!screen) return dispatch;
    return ((action: { meta?: { onSuccess?: unknown; onError?: unknown } }) =>
      dispatch(
        action?.meta && typeof action.meta === 'object'
          ? { ...action, meta: { ...action.meta, onSuccess: onlyIfFocused(screen, action.meta.onSuccess), onError: onlyIfFocused(screen, action.meta.onError) } }
          : (action as any),
      )) as AppDispatch;
  }, [dispatch, screen]);
};
export const useAppSelector = useSelector.withTypes<RootState>();
