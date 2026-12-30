import { useState } from 'react';
import { DEMO_OTP, OTP_ATTEMPTS } from '../Onboarding/const';

/** Sandbox OTP check with the same three-try lock as the consent screen. */
export const useOtpCheck = () => {
  const [otp, setOtp] = useState('');
  const [attemptsLeft, setAttemptsLeft] = useState(OTP_ATTEMPTS);
  const [wrong, setWrong] = useState(false);
  const locked = attemptsLeft === 0;

  return {
    otp,
    onChange: (v: string) => {
      setOtp(v);
      setWrong(false);
    },
    /** True when the OTP is right; a wrong one uses up a try. */
    check: () => {
      if (otp === DEMO_OTP) return true;
      setWrong(true);
      setAttemptsLeft(n => n - 1);
      return false;
    },
    /** A fresh OTP was sent. */
    reset: () => {
      setOtp('');
      setWrong(false);
      setAttemptsLeft(OTP_ATTEMPTS);
    },
    failed: wrong || locked,
    locked,
    message: locked
      ? 'Too many wrong tries. Resend the OTP.'
      : wrong
      ? `That OTP is not correct. ${attemptsLeft} ${attemptsLeft === 1 ? 'try' : 'tries'} left.`
      : undefined,
  };
};
