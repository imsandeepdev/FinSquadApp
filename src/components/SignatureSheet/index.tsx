import React, { useEffect, useState } from 'react';
import BottomSheet from '../BottomSheet';
import SegmentedControl from '../SegmentedControl';
import SignaturePad from '../SignaturePad';
import AppDropdown from '../AppDropdown';
import { AppButton } from '../AppButton';
import AppText from '../AppText';
import { View } from 'react-native';
import { responsiveSize as rs } from '../../res';

export interface SignatureResult {
  mode: 'sign' | 'thumb';
  /** Required for a thumb impression. */
  witness?: string;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  /** "Borrower · Sunita Devi" */
  title: string;
  /** Small text at the right of the title ("KFS v1"). */
  meta?: string;
  /** Who can witness a thumb impression. */
  witnessOptions?: string[];
  onDone: (result: SignatureResult) => void;
}

const DEFAULT_WITNESSES = ['Group leader', 'Center leader', 'Field officer · Simran Kaur'];

/** Sign / Thumb sheet used by the group pledge, KFS and centre declaration. */
const SignatureSheet: React.FC<Props> = ({ visible, onClose, title, meta, witnessOptions = DEFAULT_WITNESSES, onDone }) => {
  const [mode, setMode] = useState<'sign' | 'thumb'>('sign');
  const [hasInk, setHasInk] = useState(false);
  const [resetKey, setResetKey] = useState(0);
  const [witness, setWitness] = useState('');

  useEffect(() => {
    if (visible) {
      setMode('sign');
      setHasInk(false);
      setWitness('');
      setResetKey(k => k + 1);
    }
  }, [visible]);

  const ready = hasInk && (mode === 'sign' || !!witness);
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={title}
      meta={meta}
      footer={
        <View style={{ flexDirection: 'row', gap: rs(10) }}>
          <AppButton variant="secondary" title="Clear" onPress={() => setResetKey(k => k + 1)} />
          <AppButton
            variant="primary"
            title="Done"
            disabled={!ready}
            containerStyle={{ flex: 1 }}
            onPress={() => onDone({ mode, witness: mode === 'thumb' ? witness : undefined })}
          />
        </View>
      }>
      <SegmentedControl
        options={[{ label: 'Sign', value: 'sign' }, { label: 'Thumb', value: 'thumb' }]}
        value={mode}
        onChange={v => setMode(v as 'sign' | 'thumb')}
      />
      <SignaturePad mode={mode} resetKey={resetKey} onChange={setHasInk} />
      {mode === 'thumb' ? (
        <AppDropdown title="Witnessed by" placeholder="Choose a witness" value={witness} options={witnessOptions} onSelect={setWitness} />
      ) : (
        <AppText variant="xs" tone="muted">Signature is stored with time, GPS and device as evidence.</AppText>
      )}
    </BottomSheet>
  );
};

export default SignatureSheet;
