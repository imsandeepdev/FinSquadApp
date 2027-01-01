import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useDispatch } from 'react-redux';
import { branchRequests } from '../../../reduxSaga/Slice/branch/branchSlice';

/** The menu (94) is read again each time the app comes back to the front: a right given or taken on the panel shows without a new login. */
export const useMenuRefresh = () => {
  const dispatch = useDispatch();
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') dispatch(branchRequests.fetchMenu());
    });
    return () => sub.remove();
  }, [dispatch]);
};
