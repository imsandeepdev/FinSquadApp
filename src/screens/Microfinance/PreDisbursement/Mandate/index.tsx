import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiMandate from './ApiMandate';
import DemoMandate from './DemoMandate';

/** Route param `customerId`: her Autopay (52, 53); without it the demo. */
const Screen = () => {
  const { customerId } = useRoute<any>().params ?? {};
  return typeof customerId === 'number' ? <ApiMandate customerId={customerId} /> : <DemoMandate />;
};

export default Screen;
