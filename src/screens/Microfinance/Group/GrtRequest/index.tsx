import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiGrtRequest from './ApiGrtRequest';
import DemoGrtRequest from './DemoGrtRequest';

/** GRT request of a server group (`groupId`, API 35); demo groups keep the demo screen. */
const Screen = () => (typeof useRoute<any>().params?.groupId === 'number' ? <ApiGrtRequest /> : <DemoGrtRequest />);

export default Screen;
