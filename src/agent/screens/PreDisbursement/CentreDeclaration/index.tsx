import React from 'react';
import { useRoute } from '@react-navigation/native';
import ApiCentreDeclaration from './ApiCentreDeclaration';
import DemoCentreDeclaration from './DemoCentreDeclaration';

/** Route param `centerId`: that center's declaration (56, 57); without it the demo. */
const Screen = () => {
  const { centerId } = useRoute<any>().params ?? {};
  return typeof centerId === 'number' ? <ApiCentreDeclaration centerId={centerId} /> : <DemoCentreDeclaration />;
};

export default Screen;
