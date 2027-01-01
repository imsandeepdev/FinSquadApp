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
  /** An outlined side action drawn small (Login: Register this phone). */
  small?: boolean;
}

interface Props {
  /**
   * The LAST action is THE primary step (full width, crimson). Earlier actions are optional
   * side actions: small text links under it (back, decline, save draft, print...).
   * One with variant 'secondary' is a full outlined button under the primary instead.
   */
  actions: ActionBarAction[];
  /** What the primary button leads to, in words: "Aadhaar KYC & live photo". Shown as a NEXT strip. */
  next?: string;
  /** One short line (why the primary is disabled, offline note...). */
  hint?: React.ReactNode;
  /** 'row' = side action small, primary fills the rest, on one line. Default for exactly two actions; 'stack' otherwise. */
  layout?: 'stack' | 'row';
  /** Small print under the buttons (Login: this phone's session, the version). */
  below?: React.ReactNode;
}

/** Both labels of a one-line footer must fit a small phone: button text is one line and is cut, not shrunk. */
const ROW_MAX_LETTERS = 32;

/**
 * Two actions share one line, so the footer stays low. They stack when the labels are too long for it (some come from the
 * server), and an outlined 'secondary' side action keeps its own line (Login).
 */
export const defaultLayout = (actions: ActionBarAction[]): 'stack' | 'row' =>
  actions.length === 2 && actions[0].variant !== 'secondary' && actions[0].label.length + actions[1].label.length <= ROW_MAX_LETTERS ? 'row' : 'stack';

/**
 * Sticky bottom bar with ONE clear next step:
 *   [ → NEXT  Aadhaar KYC ]        what happens when you tap
 *   [   Verify Aadhaar     ]       the primary action
 *     Review consent · Save draft   optional side actions
 */
const ActionBar: React.FC<Props> = ({ actions, next, hint, layout: asked, below }) => {
  const layout = asked ?? defaultLayout(actions);
  const { theme: { themeColor: c } } = useTheme();
  const insets = useSafeAreaInsets();
  const { visible: keyboardUp } = useKeyboard();
  const s = getStyles(c);
  const primary = actions[actions.length - 1];
  // A side action asked as 'secondary' is a full outlined button under the primary (Login: Register this phone); the rest are links.
  const outlined = actions.slice(0, -1).filter(x => x.variant === 'secondary');
  const side = actions.slice(0, -1).filter(x => x.variant !== 'secondary');
  // Side actions that come with an icon are small pills in one row; without one they stay text links.
  const pills = side.some(x => !!x.icon);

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
          {outlined.map(x => (
            <AppButton key={x.label} title={x.label} icon={x.icon} variant="secondary" size={x.small ? 'sm' : undefined} onPress={x.onPress} disabled={x.disabled} loading={x.loading} />
          ))}
          {side.length ? (
            <View style={[s.links, pills && s.pills]}>
              {side.map((a, i) => (
                <React.Fragment key={a.label}>
                  {i > 0 && !pills ? <AppText variant="sm" tone="subtle">·</AppText> : null}
                  <AppButton
                    title={a.label}
                    icon={a.icon}
                    size="sm"
                    variant={a.variant === 'danger' ? 'danger' : a.icon ? 'tonal' : 'ghost'}
                    onPress={a.onPress}
                    disabled={a.disabled}
                    loading={a.loading}
                    pressableStyle={a.variant === 'danger' ? { borderColor: 'transparent' } : a.icon ? s.pill : undefined}
                  />
                </React.Fragment>
              ))}
            </View>
          ) : null}
        </>
      )}
      {below}
    </View>
  );
};

export default ActionBar;
