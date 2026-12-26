import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiGroupView from './ApiGroupView';
import DemoGroup from './DemoGroup';

/** A server group (`groupId`, API 29) opens the live view; demo groups (`group`) keep the demo one. */
const Screen = () => (typeof useRoute<any>().params?.groupId === 'number' ? <ApiGroupView /> : <DemoGroup />);

export default Screen;
