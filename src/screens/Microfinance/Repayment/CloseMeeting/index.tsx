import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCloseMeeting from './ApiCloseMeeting';
import DemoCloseMeeting from './DemoCloseMeeting';

/** Route param `centerId`: count the cash and close the live meeting (72); without one, the demo. */
const Screen = () => {
  const { centerId } = useRoute<any>().params ?? {};
  return typeof centerId === 'number' ? <ApiCloseMeeting centerId={centerId} /> : <DemoCloseMeeting />;
};

export default Screen;
