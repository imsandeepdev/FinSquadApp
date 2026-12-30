import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiRepeatLoan from './ApiRepeatLoan';
import DemoRepeatLoan from './DemoRepeatLoan';

/** Route param `loanId`: the repaid loan (75, 76); without it the demo. */
const Screen = () => {
  const { loanId } = useRoute<any>().params ?? {};
  return typeof loanId === 'number' ? <ApiRepeatLoan loanId={loanId} /> : <DemoRepeatLoan />;
};

export default Screen;
