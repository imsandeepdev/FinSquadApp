import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCenterMeeting from './ApiCenterMeeting';
import DemoCenterMeeting from './DemoCenterMeeting';

/** Route param `centerId`: the live meeting (70, 71); the demo rows open it without one. */
const Screen = () => {
  const { centerId } = useRoute<any>().params ?? {};
  return typeof centerId === 'number' ? <ApiCenterMeeting centerId={centerId} /> : <DemoCenterMeeting />;
};

export default Screen;
