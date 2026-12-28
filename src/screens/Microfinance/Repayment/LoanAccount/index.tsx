import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiLoanAccount from './ApiLoanAccount';
import DemoLoanAccount from './DemoLoanAccount';

/** Route param `loanId`: the live loan (60 to 63, 73), `followUp` ('CALL' | 'VISIT') opens the follow-up sheet, `queue` (from the meeting) is who pays next; the Home demo rows pass a `member` instead. */
const Screen = () => {
  const { loanId, followUp, queue } = useRoute<any>().params ?? {};
  return typeof loanId === 'number' ? <ApiLoanAccount loanId={loanId} followUp={followUp} queue={queue} /> : <DemoLoanAccount />;
};

export default Screen;
