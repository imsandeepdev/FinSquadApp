import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton, AppText } from '../../../../../common/components';
import { useTheme } from '../../../../../common/utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../common/res';
import { getStyles } from './styles';

interface Props {
  /** "Monthly EMI" / "Weekly instalment". */
  label: string;
  amount: string;
  /** Short right-aligned lines under the instalment: count, interest, what the customer receives. */
  lines: string[];
  onSchedule: () => void;
  onContinue: () => void;
  /** The one primary: "Next: People". */
  primaryLabel: string;
  /** Steps back one part; omit on the first part. */
  onBack?: () => void;
  /** Why the primary is disabled (blank required fields); omit when it is enabled. */
  blocker?: string;
  /** Where the primary leads, in words. */
  next: string;
}

/** Dark sticky quote: the live instalment, its breakdown, a Schedule link, and Back beside the primary button on one line. */
const QuoteBar: React.FC<Props> = ({ label, amount, lines, onSchedule, onContinue, primaryLabel, onBack, blocker, next }) => {
  const { theme: { themeColor } } = useTheme();
  const insets = useSafeAreaInsets();
  const s = getStyles(themeColor);
  return (
    <View style={[s.bar, { paddingBottom: rs(12) + (Platform.OS === 'ios' ? insets.bottom : 0) }]}>
      <View style={s.top}>
        <View>
          <AppText variant="caption" bold style={s.muted}>{label}</AppText>
          <AppText variant="display" tone="inverse" num>{amount}</AppText>
        </View>
        <View style={s.right}>
          {lines.map(line => (
            <AppText key={line} variant="caption" tone="inverse" num numberOfLines={1} adjustsFontSizeToFit>{line}</AppText>
          ))}
          <Pressable onPress={onSchedule} hitSlop={8}>
            <AppText variant="xs" tone="inverse" bold style={s.link}>Schedule</AppText>
          </Pressable>
        </View>
      </View>
      {blocker ? (
        <AppText variant="xs" align="center" style={s.muted}>{blocker}</AppText>
      ) : (
        <AppText variant="xs" align="center" style={s.muted}>{`Next → ${next}`}</AppText>
      )}
      {/* One line: a small Back, and the primary takes the rest. */}
      <View style={s.actions}>
        {onBack ? <AppButton variant="outlineOnInk" icon="chevLeft" title="Back" onPress={onBack} /> : null}
        <AppButton variant="primary" title={primaryLabel} disabled={!!blocker} onPress={onContinue} containerStyle={s.primary} />
      </View>
    </View>
  );
};

export default QuoteBar;
