import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCgtSession from './ApiCgtSession';
import DemoCgtSession from './DemoCgtSession';

/** CGT session of a server group (`groupId`, API 34); demo groups keep the demo screen. */
const Screen = () => (typeof useRoute<any>().params?.groupId === 'number' ? <ApiCgtSession /> : <DemoCgtSession />);

export default Screen;
