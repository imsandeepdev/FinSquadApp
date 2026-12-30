import { useCallback, useState } from 'react';
import { isSessionError, toApiError } from '../../reduxSaga/Helper/common/apiHelper';
import { sessionExpired } from '../../reduxSaga/Slice/auth/authSlice';
import { useAppDispatch } from '../../reduxSaga/Store';
import { canSaveToDownloads, openFile } from '../../common/utils/openFile';
import { useToast } from '../../common/utils/provider/toastProvider';

/** View / Download of the API's files. `opening` is the path being fetched (for the button's spinner). */
export const useOpenFile = () => {
  const toast = useToast();
  const dispatch = useAppDispatch();
  const [opening, setOpening] = useState<string | null>(null);

  const open = useCallback(
    async (path: string, name: string, save = false) => {
      setOpening(path);
      try {
        await openFile(path, name, save);
        if (save && canSaveToDownloads) toast.show('Saved in Downloads · LoanSetu');
      } catch (e) {
        const error = toApiError(e);
        if (isSessionError(error)) dispatch(sessionExpired());
        else toast.show(error.message, { tone: error.code === 'NETWORK' || error.code === 'TIMEOUT' ? 'warning' : 'danger' });
      } finally {
        setOpening(null);
      }
    },
    [dispatch, toast],
  );
  return { open, opening };
};
