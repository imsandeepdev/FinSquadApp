import { useCallback, useEffect, useState } from 'react';

/** Resend timer: `label` reads "0:24"; `restart(seconds?)` after an OTP is sent, with the server's resendAfterSec. */
export const useCountdown = (seconds: number) => {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft(l => l - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  const restart = useCallback((s?: number) => setLeft(s ?? seconds), [seconds]);
  const m = Math.floor(left / 60);
  return { left, restart, label: `${m}:${String(left - m * 60).padStart(2, '0')}` };
};
