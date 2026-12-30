import { useEffect, useRef } from 'react';
import { keepPending, loadPending } from '../../reduxSaga/Config';
import { useAppSelector } from '../../reduxSaga/Store';
import { useToast } from '../../common/utils/provider/toastProvider';

const SAVE_DELAY_MS = 800;
const ignore = () => undefined;

/**
 * Keeps an unsaved form in the phone's secure storage, so it is back when the app was closed in the middle. Leaving the screen
 * (saved, discarded or logged out) removes it. Never pass Aadhaar, PAN, OTP, signatures or photos. `name` null: not kept.
 */
export const useFormDraft = <T>(name: string | null, value: T, dirty: boolean, restore: (saved: T) => void) => {
  const toast = useToast();
  const userId = useAppSelector(s => s.auth.user?.id);
  const key = name && userId !== undefined ? `draft.${userId}.${name}` : null;
  const ready = useRef(false);
  const latest = useRef(restore);
  latest.current = restore;

  useEffect(() => {
    if (!key) return;
    let open = true;
    loadPending<T>(key)
      .then(saved => {
        if (!open) return;
        ready.current = true;
        if (saved) {
          latest.current(saved);
          toast.show('Your unsaved entries are back', { tone: 'info' });
        }
      })
      .catch(() => {
        ready.current = true;
      });
    return () => {
      open = false;
      keepPending(key, null).catch(ignore);
    };
  }, [key, toast]);

  const text = JSON.stringify(value);
  useEffect(() => {
    if (!key || !ready.current) return;
    // Saved on this screen, or typed back to what it was: nothing is unsaved any more.
    const t = setTimeout(() => keepPending(key, dirty ? JSON.parse(text) : null).catch(ignore), SAVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [key, text, dirty]);
};
