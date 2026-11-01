import React from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '../AppButton';
import AppText from '../AppText';
import AppIcon, { IconName } from '../AppIcon';
import { ButtonVariant } from '../AppButton/styles';
import { useTheme } from '../../utils/provider/themeProvider';
import { useKeyboard } from '../../utils/provider/keyboardProvider';
import { responsiveSize as rs } from '../../res';
import { getStyles } from './styles';

export interface ActionBarAction {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
}

interface Props {
  /**
   * The LAST action is THE primary step (full width, crimson). Earlier actions are optional
   * side actions: small text links under it (back, decline, save draft, print...).
   */
  actions: ActionBarAction[];
  /** What the primary button leads to, in words: "Aadhaar KYC & live photo". Shown as a NEXT strip. */
  next?: string;
  /** One short line (why the primary is disabled, offline note...). */
  hint?: React.ReactNode;
  /** 'row' = old side-by-side buttons; only for two true alternatives of equal weight. */
  layout?: 'stack' | 'row';
}

/**
 * Sticky bottom bar with ONE clear next step:
 *   [ → NEXT  Aadhaar KYC ]        what happens when you tap
 *   [   Verify Aadhaar     ]       the primary action
 *     Review consent · Save draft   optional side actions
 */
const ActionBar: React.FC<Props> = ({ actions, next, hint, layout = 'stack' }) => {
  const { theme: { themeColor: c } } = useTheme();
  const insets = useSafeAreaInsets();
  const { visible: keyboardUp } = useKeyboard();
  const s = getStyles(c);
  const primary = actions[actions.length - 1];
  const side = actions.slice(0, -1);

  const caption = (node: React.ReactNode) =>
    typeof node === 'string' ? (
      <AppText variant="xs" tone="muted" align="center">{node}</AppText>
    ) : (
      node
    );

  return (
    <View style={[s.bar, { paddingBottom: rs(10) + (Platform.OS === 'ios' && !keyboardUp ? insets.bottom : 0) }]}>
      {next ? (
        <View style={s.next}>
          <View style={s.nextTag}>
            <AppText variant="caps" tone="brand" style={{ fontSize: rs(10) }}>Next</AppText>
          </View>
          <AppIcon name="arrowRight" size={14} color={c.textMuted} />
          <AppText variant="sm" bold numberOfLines={1} style={{ flex: 1 }}>{next}</AppText>
        </View>
      ) : null}
      {hint ? caption(hint) : null}

      {layout === 'row' ? (
        <View style={s.row}>
          {actions.map((a, i) => (
            <AppButton
              key={a.label}
              title={a.label}
              icon={a.icon}
              onPress={a.onPress}
              disabled={a.disabled}
              loading={a.loading}
              variant={a.variant ?? (i === actions.length - 1 ? 'primary' : 'secondary')}
              containerStyle={i === actions.length - 1 ? { flex: 1 } : undefined}
            />
          ))}
        </View>
      ) : (
        <>
          <AppButton
            title={primary.label}
            icon={primary.icon}
            onPress={primary.onPress}
            disabled={primary.disabled}
            loading={primary.loading}
            variant={primary.variant ?? 'primary'}
          />
          {side.length ? (
            <View style={s.links}>
              {side.map((a, i) => (
                <React.Fragment key={a.label}>
                  {i > 0 ? <AppText variant="sm" tone="subtle">·</AppText> : null}
                  <AppButton
                    title={a.label}
                    icon={a.icon}
                    size="sm"
                    variant={a.variant === 'danger' ? 'danger' : 'ghost'}
                    onPress={a.onPress}
                    disabled={a.disabled}
                    loading={a.loading}
                    pressableStyle={a.variant === 'danger' ? { borderColor: 'transparent' } : undefined}
                  />
                </React.Fragment>
              ))}
            </View>
          ) : null}
        </>
      )}
    </View>
  );
};

export default ActionBar;
