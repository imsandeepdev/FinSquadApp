// How a staff screen reads and saves through the branch APIs (src/reduxSaga, module `branch`).
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useToast } from '../common/utils/provider/toastProvider';
import { hasCode } from '../reduxSaga/Helper/common/apiHelper';
import { may as mayOf } from '../reduxSaga/Helper/branch/branchHelper';
import { BranchApiKey, branchApi } from '../reduxSaga/Request/branch';
import { BranchState, KEPT, branchRequests } from '../reduxSaga/Slice/branch/branchSlice';
import { callState } from '../reduxSaga/Slice/common/apiStatus';
import { useAppDispatch, useAppSelector } from '../reduxSaga/Store';
import { ApiError } from '../reduxSaga/TypeRequest/common/apiTypes';
import { STAFF_APP, staffTab } from './nav';

type ReadKey = Extract<keyof typeof KEPT, `fetch${string}`>;
type Kept<K extends ReadKey> = NonNullable<BranchState[(typeof KEPT)[K]]>;
type Arg<K extends BranchApiKey> = Parameters<(typeof branchApi)[K]>[0];
type Answer<K extends BranchApiKey> = Awaited<ReturnType<(typeof branchApi)[K]>>;

/**
 * Reads one API each time the screen comes to the front, and gives its last answer. `arg` must be a plain value (an id, a step):
 * it is compared by its text. `mine` says whether the kept answer is the one this screen asked for (another loan's answer is not shown).
 */
export function useRead<K extends ReadKey>(key: K, arg?: Arg<K>, mine: (data: Kept<K>) => boolean = () => true) {
  const dispatch = useAppDispatch();
  const kept = useAppSelector(s => s.branch[KEPT[key]]) as Kept<K> | null;
  const state = useAppSelector(s => callState(s.branch.status, key));
  const text = JSON.stringify(arg ?? null);
  const reload = useCallback(() => {
    dispatch((branchRequests[key] as (a: unknown) => { type: string })(JSON.parse(text) ?? undefined));
  }, [dispatch, key, text]);
  useFocusEffect(reload);
  // The right to this screen was taken on the panel while it was open (403 FORBIDDEN; the saga reads the menu again): back to Home.
  const navigation = useNavigation<any>();
  const route = useRoute();
  const toast = useToast();
  const branch = useAppSelector(s => s.branch.menu?.home === 'BRANCH');
  const before = useRef(state.error);
  useEffect(() => {
    if (state.error === before.current || !hasCode(state.error, 'FORBIDDEN') || route.name === staffTab('home')) return;
    before.current = state.error;
    toast.show('This is no longer part of your work', { tone: 'info' });
    if (branch) navigation.popTo(STAFF_APP, { screen: staffTab('home') });
    else navigation.popTo('MainApp');
  }, [state.error, route.name, branch, navigation, toast]);
  const data = kept && mine(kept) ? kept : null;
  return { data, loading: state.loading, error: data ? null : state.error, reload };
}

/** Rights and buttons of this person, from the menu (94). Never from the name of a role. */
export const useMenu = () => {
  const menu = useAppSelector(s => s.branch.menu);
  return useMemo(() => ({ menu, may: (right: string) => mayOf(menu, right) }), [menu]);
};

/**
 * Saves through one API. An error is shown as it came; "somebody did it first" (409) and "not yours" (403, 404) also run `onRefused`,
 * so the screen loads again or goes back. Nothing is sent a second time by itself.
 */
export const useSave = () => {
  const dispatch = useAppDispatch();
  const toast = useToast();
  return useCallback(<K extends BranchApiKey>(key: K, arg: Arg<K>, on: { done?: (answer: Answer<K>) => void; refused?: (error: ApiError) => void; quiet?: (error: ApiError) => boolean } = {}) => {
    dispatch((branchRequests[key] as (a: unknown, c: object) => { type: string })(arg, {
      onSuccess: (answer: Answer<K>) => on.done?.(answer),
      onError: (error: ApiError) => {
        if (on.quiet?.(error)) return;
        toast.show(error.message, { tone: 'danger' });
        if (error.status === 409 || error.status === 404 || hasCode(error, 'NOT_YOUR_LEAD', 'RULES_NOT_PASSED' as never)) on.refused?.(error);
      },
    }));
  }, [dispatch, toast]);
};

/** True while the save `key` runs: its button shows the spinner and cannot be pressed again. */
export const useSaving = (...keys: BranchApiKey[]) => useAppSelector(s => keys.some(k => callState(s.branch.status, k).loading));
