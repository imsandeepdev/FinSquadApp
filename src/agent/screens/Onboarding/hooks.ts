import { useCallback, useEffect, useRef, useState } from 'react';
import { motionEnabled } from '../../../common/utils/motion';

/** True once any value differs from what it was on the first render (feeds useDiscardGuard). */
export const useDirty = (values: unknown) => {
  const initial = useRef(JSON.stringify(values)).current;
  return JSON.stringify(values) !== initial;
};

/**
 * Success moment before moving on: `celebrating` is true for `ms` (show a SuccessBurst), then `then` runs.
 * With motion off (jest, reduce-motion) `then` runs at once. The timer is cleared on unmount.
 */
export const useCelebrate = (ms = 900) => {
  const [celebrating, setCelebrating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  const celebrate = useCallback(
    (then: () => void) => {
      if (!motionEnabled()) {
        then();
        return;
      }
      setCelebrating(true);
      timer.current = setTimeout(then, ms);
    },
    [ms],
  );
  return { celebrating, celebrate };
};

/** "Still needed: Full name, Mobile" for the hint of a disabled primary; undefined when nothing is blank. */
export const missingHint = (fields: [label: string, value: string | undefined][]) => {
  const missing = fields.filter(([, v]) => !v?.trim()).map(([label]) => label);
  return missing.length ? `Still needed: ${missing.join(', ')}` : undefined;
};

type Nav = { getState: () => { routes: { name: string }[] }; popTo: (...a: any[]) => void; replace: (...a: any[]) => void };

export const inStack = (navigation: Nav, name: string) => navigation.getState().routes.some(r => r.name === name);

/**
 * End of a form: back to the screen it was opened from when that is already in the stack (an edit),
 * otherwise the form is replaced, so Back from the next screen does not land on a stale form.
 */
export const leaveForm = (navigation: Nav, name: string, params?: object) =>
  inStack(navigation, name) ? navigation.popTo(name, params, { merge: true }) : navigation.replace(name, params);
