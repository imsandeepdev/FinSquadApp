import React from 'react';
import { useRoute } from '@react-navigation/native';
import AgentView from './AgentView';
import OperationsView from './OperationsView';
import { RepaymentMode } from './const';

/**
 * S92 pre-disbursement (stage 8). One screen, driven by route params:
 *  - role: 'agent' (default) | 'operations'  -> mockups 175/176/178 | 181
 *  - repaymentMode: 'cash' (default) | 'upi' | 'autopay'  -> 175/176 | 178
 *  - declarationSigned: set by CentreDeclaration on return -> 7 of 7, "Track disbursement"
 *  - esigned: set by Esign when both signers have signed
 */
const PreDisbursementScreen = () => {
  const params = useRoute<any>().params ?? {};
  const mode: RepaymentMode = ['upi', 'autopay'].includes(params.repaymentMode) ? params.repaymentMode : 'cash';
  return params.role === 'operations' ? (
    <OperationsView />
  ) : (
    <AgentView initialMode={mode} declarationSigned={!!params.declarationSigned} esigned={!!params.esigned} />
  );
};

export default PreDisbursementScreen;
