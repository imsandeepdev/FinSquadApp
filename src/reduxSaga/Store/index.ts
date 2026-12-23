import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import createSagaMiddleware from 'redux-saga';
import rootSaga from '../Saga';
import auth from '../Slice/auth/authSlice';
import center from '../Slice/center/centerSlice';
import collect from '../Slice/collect/collectSlice';
import customers from '../Slice/customers/customersSlice';
import group from '../Slice/group/groupSlice';
import home from '../Slice/home/homeSlice';
import loan from '../Slice/loan/loanSlice';
import master from '../Slice/master/masterSlice';
import onboarding from '../Slice/onboarding/onboardingSlice';
import payout from '../Slice/payout/payoutSlice';

const rootReducer = combineReducers({ auth, master, onboarding, customers, loan, center, group, payout, collect, home });

const sagaMiddleware = createSagaMiddleware();

export const store = configureStore({
  reducer: rootReducer,
  // Request actions carry screen callbacks (meta) and FormData files, which are not serializable.
  middleware: getDefault => getDefault({ thunk: false, serializableCheck: false }).concat(sagaMiddleware),
});

sagaMiddleware.run(rootSaga);

export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
