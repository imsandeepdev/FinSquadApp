import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiGroupPledge from './ApiGroupPledge';
import DemoGroupPledge from './DemoGroupPledge';

/** Pledge of a server group (`groupId`, API 33); demo groups keep the demo screen. */
const Screen = () => (typeof useRoute<any>().params?.groupId === 'number' ? <ApiGroupPledge /> : <DemoGroupPledge />);

export default Screen;
