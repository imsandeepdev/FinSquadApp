import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiEsign from './ApiEsign';
import DemoEsign from './DemoEsign';

/** Route param `customerId`: her loan agreement (50, 51); without it the demo. */
const Screen = () => {
  const { customerId } = useRoute<any>().params ?? {};
  return typeof customerId === 'number' ? <ApiEsign customerId={customerId} /> : <DemoEsign />;
};

export default Screen;
