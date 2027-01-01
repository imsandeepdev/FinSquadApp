
export type ToneColors = { fg: string; bg: string; border: string; solid: string };
export type ToneName = 'success' | 'warning' | 'danger' | 'info' | 'review' | 'neutral';

export type ThemeColorType = {
  white: string;
  black: string;
  lightBlack: string;
  lightWhite: string;
  modelBackground: string;
  barStyle: 'dark-content' | 'light-content';

  // success / error / info
  errorColor: string;
  successColor: string;
  infoColor: string;

  // app theme
  appLightColor: string;
  appColor: string;
  secAppColor: string;
  secLightAppColor: string;

  // text colors
  primaryText: string;
  primaryLightText: string;
  secondaryText: string;
  secondaryLightText: string;
  errorText: string;
  infoText: string;
  appTextColor: string;
  appLightTextColor: string;
  secAppText: string;
  secLightAppText: string;
  placeHolder: string;
  borderColor: string;

  // extra
  background: string;
  cardColor: string;

  transparent_SecAppColor: string;

  // layered surfaces / states (NEW - must exist on every theme)
  surface: string;
  overlay: string;
  disabled: string;
  shadow: string;

  // Signal design system (mobile-tokens.css) - additive tokens used by the
  // shared UI kit (Card, StatusChip, ActionBar, ...). Brand = appColor.
  ink: string; // graphite chrome (Home header, dark quote bars)
  ink2: string;
  inkMuted: string; // secondary text on ink
  primarySoft: string;
  primarySoft2: string;
  brandText: string;
  surface2: string;
  surface3: string;
  /** Loading bones (Skeleton): visible on a card and on the page, in both themes. */
  skeleton: string;
  borderStrong: string;
  borderSubtle: string;
  borderInput: string;
  textMuted: string;
  textSubtle: string;
  tone: Record<ToneName, ToneColors>;
  cibil: { poor: string; fair: string; good: string; excellent: string };
};

export type ThemeMode = 'light' | 'dark';

export type AppThemeTypes = {
  mode: ThemeMode;
  themeColor: ThemeColorType;
};
