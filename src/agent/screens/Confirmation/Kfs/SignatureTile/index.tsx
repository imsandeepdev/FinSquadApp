import React from 'react';
import { View } from 'react-native';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { AppIcon, AppText, Card, Reveal, StatusChip } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../common/res';
import { styles as s } from './styles';

export interface Signed {
  mode: 'sign' | 'thumb';
  /** HH:MM the signature was captured. */
  time: string;
}

interface Props {
  who: string;
  signed?: Signed;
  onPress: () => void;
}

/** "Tap to sign / thumb" slot that turns into a Signed card with the captured thumb or signature. */
const SignatureTile: React.FC<Props> = ({ who, signed, onPress }) => {
  const { theme: { themeColor: c } } = useTheme();
  if (!signed) {
    return (
      <Card variant="dashed" onPress={onPress} style={s.tile}>
        <AppText variant="caps" tone="muted">{who}</AppText>
        <View style={s.center}>
          <AppIcon name="fingerprint" size={26} color={c.textMuted} />
          <AppText variant="xs" tone="muted">Tap to sign / thumb</AppText>
        </View>
      </Card>
    );
  }
  return (
    <Card onPress={onPress} style={s.tile}>
      <View style={s.head}>
        <AppText variant="caps" tone="muted" style={{ flex: 1 }} numberOfLines={1}>{who}</AppText>
        <Reveal distance={6}>
          <StatusChip label="Signed" tone="success" icon="check" size="sm" />
        </Reveal>
      </View>
      <View style={s.center}>
        {signed.mode === 'thumb' ? (
          <Svg width={rs(40)} height={rs(52)} viewBox="0 0 40 52">
            {[18, 14, 10, 6, 2].map(r => (
              <Ellipse key={r} cx="20" cy="27" rx={r + 2} ry={(r + 2) * 1.25} fill="none" stroke={c.tone.info.solid} strokeWidth="2" />
            ))}
          </Svg>
        ) : (
          <Svg width={rs(110)} height={rs(32)} viewBox="0 0 118 34">
            <Path
              d="M4 24c8-14 14-18 18-12s-4 14 2 12 10-16 16-14-2 14 4 13 8-9 13-9 3 8 9 7 8-6 14-6 6 5 11 4 8-4 13-5"
              fill="none"
              stroke={c.primaryText}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </Svg>
        )}
        <AppText variant="caption" tone="muted" num>{signed.mode === 'thumb' ? 'Thumb' : 'Signed'} · {signed.time}</AppText>
      </View>
    </Card>
  );
};

export default SignatureTile;
