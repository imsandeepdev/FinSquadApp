import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiApplicationStatus from './ApiApplicationStatus';
import DemoApplicationStatus from './DemoApplicationStatus';

/** The open customer's application and credit's decision (customer file); the Home demo rows pass a `scenario`. */
const Screen = () => (useRoute<any>().params?.scenario ? <DemoApplicationStatus /> : <ApiApplicationStatus />);

export default Screen;
