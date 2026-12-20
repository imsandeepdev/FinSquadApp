import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import createSagaMiddleware from 'redux-saga';
import rootSaga from '../Saga';
import auth from '../Slice/authSlice';
import center from '../Slice/centerSlice';
import collect from '../Slice/collectSlice';
import customers from '../Slice/customersSlice';
import group from '../Slice/groupSlice';
import home from '../Slice/homeSlice';
import loan from '../Slice/loanSlice';
import master from '../Slice/masterSlice';
import onboarding from '../Slice/onboardingSlice';
import payout from '../Slice/payoutSlice';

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
