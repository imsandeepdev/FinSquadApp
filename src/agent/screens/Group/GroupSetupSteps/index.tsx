import React from 'react';
import { Pressable, View } from 'react-native';
import { AppIcon, AppText, Card } from '../../../../common/components';
import { useTheme } from '../../../../common/utils/provider/themeProvider';
import { useToast } from '../../../../common/utils/provider/toastProvider';
import { STEP_SHORT, STEP_TITLES, SetupFacts, StepId, setupSteps, stepNumber, stepText } from './const';
import { getStyles } from './styles';

interface Props {
  facts: SetupFacts;
  /** Opens the screen of a step. Steps without a target of their own (name) are not tappable. */
  onStep?: (id: StepId) => void;
}

/** Steps that have a screen or sheet of their own to open. */
const TARGETS: StepId[] = ['members', 'verify', 'pledge', 'training', 'test', 'center'];

/**
 * "Group setup · step 3 of 7": the 7 official steps as a compact row. Graphite tick = done, crimson ring = now,
 * outline = open, lock = not yet (tap it to read why). Computed from the group's facts, so it follows the group.
 */
const GroupSetupSteps: React.FC<Props> = ({ facts, onStep }) => {
  const { theme: { themeColor } } = useTheme();
  const s = getStyles(themeColor);
  const toast = useToast();
  const steps = setupSteps(facts);

  const press = (id: StepId, why?: string) => (why ? toast.show(`Locked · ${why}`, { tone: 'warning', icon: 'lock' }) : onStep?.(id));

  return (
    <Card padded={12}>
      <AppText variant="caps" tone="muted" style={s.head}>{`Group setup · ${stepNumber(facts).toLowerCase()}`}</AppText>
      <View>
        <View style={s.rail} />
        <View style={s.row}>
          {steps.map((st, i) => {
            const tappable = st.state === 'locked' || (!!onStep && TARGETS.includes(st.id));
            return (
              <Pressable
                key={st.id}
                style={s.item}
                disabled={!tappable}
                onPress={() => press(st.id, st.why)}
                accessibilityRole="button"
                accessibilityLabel={`Step ${i + 1}: ${STEP_TITLES[st.id]}`}
                accessibilityState={{ selected: st.state === 'now' }}>
                <View style={[s.node, st.state === 'done' && s.done, st.state === 'now' && s.now]}>
                  {st.state === 'done' ? (
                    <AppIcon name="check" size={14} color={themeColor.white} strokeWidth={3} />
                  ) : st.state === 'locked' ? (
                    <AppIcon name="lock" size={12} color={themeColor.textSubtle} />
                  ) : (
                    <AppText variant="caption" bold num tone={st.state === 'now' ? 'default' : 'muted'}>{i + 1}</AppText>
                  )}
                </View>
                <AppText variant="caption" bold={st.state === 'now'} tone={st.state === 'now' ? 'default' : 'muted'} numberOfLines={1} align="center" style={s.label}>
                  {STEP_SHORT[st.id]}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
      <AppText variant="xs" tone="muted" style={s.note}>{stepText(facts)}</AppText>
    </Card>
  );
};

export default GroupSetupSteps;
