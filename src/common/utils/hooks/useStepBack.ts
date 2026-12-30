import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

/**
 * Android hardware back steps to the previous part of a multi-part screen first
 * (the header back does the same through ScreenLayout `onBack`). Pass undefined on the first part.
 */
export const useStepBack = (stepBack?: () => void) => {
  useFocusEffect(
    useCallback(() => {
      if (!stepBack) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        stepBack();
        return true;
      });
      return () => sub.remove();
    }, [stepBack]),
  );
};
