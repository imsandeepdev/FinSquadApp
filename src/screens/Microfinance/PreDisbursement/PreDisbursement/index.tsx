import React from 'react';
import { useRoute } from '@react-navigation/native';
import AgentView from './AgentView';
import ApiPapers from './ApiPapers';
import OperationsView from './OperationsView';
import { RepaymentMode } from './const';

/**
 * Pre-disbursement (stage 8). Route param `customerId`: the live payout checklist of that customer (API 47 to 55).
 * Without it the Home demo rows show the mockups, driven by route params:
 *  - role: 'agent' (default) | 'operations'  -> mockups 175/176/178 | 181
 *  - repaymentMode: 'cash' (default) | 'upi' | 'autopay'  -> 175/176 | 178
 *  - declarationSigned: set by CentreDeclaration on return -> 7 of 7, "Track disbursement"
 *  - esigned: set by Esign when both signers have signed
 */
const PreDisbursementScreen = () => {
  const params = useRoute<any>().params ?? {};
  if (typeof params.customerId === 'number') return <ApiPapers customerId={params.customerId} />;
  const mode: RepaymentMode = ['upi', 'autopay'].includes(params.repaymentMode) ? params.repaymentMode : 'cash';
  return params.role === 'operations' ? (
    <OperationsView />
  ) : (
    <AgentView initialMode={mode} declarationSigned={!!params.declarationSigned} esigned={!!params.esigned} />
  );
};

export default PreDisbursementScreen;
