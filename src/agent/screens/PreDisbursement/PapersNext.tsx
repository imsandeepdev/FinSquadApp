import React from 'react';
import { StackActions, useNavigation } from '@react-navigation/native';
import { ActionBar } from '../../../common/components';
import { MFI_ROUTES } from '../../../common/utils/const';
import { officerTask } from '../../../reduxSaga/Helper/payout/payoutHelper';
import { PayoutPapers } from '../../../reduxSaga/TypeRequest/payout';

/**
 * The footer of a payout paper that is finished (agreement signed, Autopay approved): a finished screen had no button at all, and
 * the officer did not know where to go. It says what is still open for him and leads back to the payout checklist, which opens it.
 */
const PapersNext: React.FC<{ papers: PayoutPapers; customerId: number }> = ({ papers, customerId }) => {
  const navigation = useNavigation<any>();
  const task = officerTask(papers, () => true);
  return (
    <ActionBar
      next={task ? task.label : undefined}
      hint={task ? undefined : papers.payoutStarted ? 'The payout has started' : 'Nothing more for you here · operations pays out next'}
      actions={[{
        label: task ? 'Continue with the payout papers' : 'Back to the payout papers',
        icon: 'arrowRight',
        // popTo: the checklist that is already open is shown again, not a second one on top.
        onPress: () => navigation.dispatch(StackActions.popTo(MFI_ROUTES.PRE_DISBURSEMENT, { customerId })),
      }]}
    />
  );
};

export default PapersNext;
