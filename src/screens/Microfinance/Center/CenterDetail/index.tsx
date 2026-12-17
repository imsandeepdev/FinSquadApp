import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCenterDetail from './ApiCenterDetail';
import DemoCenterDetail from './DemoCenterDetail';

/** Route param `centerId` (a server center) opens the live screen; the demo centers (param `code`) keep the demo one. */
const CenterDetailScreen = () => (typeof useRoute<any>().params?.centerId === 'number' ? <ApiCenterDetail /> : <DemoCenterDetail />);

export default CenterDetailScreen;
