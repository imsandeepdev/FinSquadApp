import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCreateGroup from './ApiCreateGroup';
import DemoCreateGroup from './DemoCreateGroup';

/** Create a group in a server center (`centerId`); the demo store flow keeps the other params. */
const Screen = () => (typeof useRoute<any>().params?.centerId === 'number' ? <ApiCreateGroup /> : <DemoCreateGroup />);

export default Screen;
