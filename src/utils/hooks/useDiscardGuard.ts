import { useCallback, useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useDialog } from '../provider/dialogProvider';

/**
 * Asks "Discard changes?" (custom dialog) before the user leaves a screen with unsaved input
 * (header back, swipe back and the Android back button all go through here).
 *
 *   const { allowLeave } = useDiscardGuard(dirty);
 *   const save = () => { allowLeave(); navigation.navigate(...); };
 *
 * Call `allowLeave()` right before your own navigation after a successful save.
 */
export const useDiscardGuard = (dirty: boolean) => {
  const navigation = useNavigation<any>();
  const { confirm } = useDialog();
  const bypass = useRef(false);
  const allowLeave = useCallback(() => {
    bypass.current = true;
  }, []);

  useEffect(() => {
    if (!dirty) {
      return;
    }
    return navigation.addListener('beforeRemove', (e: any) => {
      if (bypass.current) {
        return;
      }
      e.preventDefault();
      confirm({
        title: 'Discard changes?',
        message: 'You have unsaved changes on this screen. If you leave now they will be lost.',
        confirmLabel: 'Discard',
        cancelLabel: 'Keep editing',
        tone: 'danger',
        icon: 'trash',
      }).then(discard => {
        if (discard) {
          bypass.current = true;
          navigation.dispatch(e.data.action);
        }
      });
    });
  }, [dirty, navigation, confirm]);

  return { allowLeave };
};
