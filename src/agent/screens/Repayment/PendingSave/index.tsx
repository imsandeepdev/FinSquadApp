import React from 'react';
import { View } from 'react-native';
import { AppButton, Callout } from '../../../../common/components';
import { responsiveSize as rs } from '../../../../common/res';

interface Props {
  /** "payment" / "deposit". */
  what: string;
  /** "₹364 · Cash". */
  line: string;
  /** Warning for the officer: do not take / hand over the money again. */
  warning: string;
  loading: boolean;
  onCheck: () => void;
  /** "I will check the payments first": forgets the kept entry, so a stuck one cannot block the officer for good. */
  onDrop: () => void;
  dropping: boolean;
}

/** A save that was sent and got no answer: the same entry is sent again with the same id, so it is never saved twice. */
const PendingSave: React.FC<Props> = ({ what, line, warning, loading, onCheck, onDrop, dropping }) => (
  <Callout tone="danger" icon="alert" title={`No answer yet for the last ${what} · ${line}`} description={warning}>
    <View style={{ gap: rs(6), marginTop: rs(8) }}>
      <AppButton icon="refresh" title={`Check the last ${what}`} loading={loading} disabled={loading || dropping} onPress={onCheck} />
      <AppButton size="sm" variant="ghost" title={`I will check the ${what}s first`} loading={dropping} disabled={loading || dropping} onPress={onDrop} />
    </View>
  </Callout>
);

export default PendingSave;
