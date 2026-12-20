import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiLoanAccount from './ApiLoanAccount';
import DemoLoanAccount from './DemoLoanAccount';

/** Route param `loanId`: the live loan (60 to 63); the Home demo rows pass a `member` instead. */
const Screen = () => {
  const { loanId } = useRoute<any>().params ?? {};
  return typeof loanId === 'number' ? <ApiLoanAccount loanId={loanId} /> : <DemoLoanAccount />;
};

export default Screen;
