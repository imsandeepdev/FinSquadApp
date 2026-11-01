import { useCallback, useEffect, useState } from 'react';

/** Resend timer: `label` reads "0:24"; `restart()` after the OTP is sent again. */
export const useCountdown = (seconds: number) => {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const restart = useCallback(() => setLeft(seconds), [seconds]);
  return { left, restart, label: `0:${String(left).padStart(2, '0')}` };
};
