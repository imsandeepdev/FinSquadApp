import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton, AppText } from '../../../../../components';
import { useTheme } from '../../../../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../../../../res';
import { getStyles } from './styles';

interface Props {
  /** "Monthly EMI" / "Weekly instalment". */
  label: string;
  amount: string;
  /** Short right-aligned lines under the instalment: count, interest, what the customer receives. */
  lines: string[];
  onSchedule: () => void;
  /** Omit to hide the Save draft link. */
  onSaveDraft?: () => void;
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

/** Dark sticky quote: the live instalment, its breakdown, a Schedule link and the two footer buttons. */
const QuoteBar: React.FC<Props> = ({ label, amount, lines, onSchedule, onSaveDraft, onContinue, primaryLabel, onBack, blocker, next }) => {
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
      <AppButton variant="primary" title={primaryLabel} disabled={!!blocker} onPress={onContinue} />
      <View style={s.links}>
        {onBack ? (
          <Pressable onPress={onBack} hitSlop={8} accessibilityRole="button">
            <AppText variant="sm" tone="inverse" bold style={s.link}>Back</AppText>
          </Pressable>
        ) : null}
        {onBack && onSaveDraft ? <AppText variant="sm" style={s.muted}>·</AppText> : null}
        {onSaveDraft ? (
          <Pressable onPress={onSaveDraft} hitSlop={8} accessibilityRole="button">
            <AppText variant="sm" tone="inverse" bold style={s.link}>Save draft</AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

export default QuoteBar;
