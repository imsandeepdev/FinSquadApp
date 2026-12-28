import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCenterMeeting from './ApiCenterMeeting';
import DemoCenterMeeting from './DemoCenterMeeting';

/** Route param `centerId`: the live meeting (70, 71), on one group with `groupId` (the center sheet's Collect); the demo rows open it without one. */
const Screen = () => {
  const { centerId, groupId } = useRoute<any>().params ?? {};
  return typeof centerId === 'number' ? <ApiCenterMeeting centerId={centerId} groupId={groupId} /> : <DemoCenterMeeting />;
};

export default Screen;
