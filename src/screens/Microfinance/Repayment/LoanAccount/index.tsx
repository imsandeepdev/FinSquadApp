import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiLoanAccount from './ApiLoanAccount';
import DemoLoanAccount from './DemoLoanAccount';

/** Route param `loanId`: the live loan (60 to 63, 73), `followUp` ('CALL' | 'VISIT') opens the follow-up sheet; the Home demo rows pass a `member` instead. */
const Screen = () => {
  const { loanId, followUp } = useRoute<any>().params ?? {};
  return typeof loanId === 'number' ? <ApiLoanAccount loanId={loanId} followUp={followUp} /> : <DemoLoanAccount />;
};

export default Screen;
