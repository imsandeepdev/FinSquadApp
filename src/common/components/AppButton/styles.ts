import {StyleSheet} from 'react-native';
import {responsiveSize} from '../../res';
import { ThemeColorType } from '../../res/colors/theme.types';

export const getStyles = (AppColor: ThemeColorType) =>
StyleSheet.create({
  mainContainer: {
    borderRadius: responsiveSize(8),
    backgroundColor: AppColor.appColor,
    marginHorizontal: responsiveSize(20),
  },
  titleText: {
    fontSize: responsiveSize(16),
    color: AppColor.white,
    fontWeight: '600',
    textAlign:'center'
  },
  pressableContainer: {
    height: responsiveSize(45),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedStyle: {
    opacity: 0.5,
  },
});

export type ButtonVariant = 'primary' | 'secondary' | 'tonal' | 'ghost' | 'danger' | 'dangerSolid' | 'onInk' | 'outlineOnInk';
export type ButtonSize = 'sm' | 'md' | 'lg';

const SIZES = {
  sm: {h: 36, r: 8, padH: 12, font: 14},
  md: {h: 48, r: 10, padH: 18, font: 16},
  lg: {h: 54, r: 12, padH: 20, font: 16},
};

/** Design-kit buttons (variant prop). Legacy callers keep getStyles above. */
export const getVariantStyles = (
  c: ThemeColorType,
  variant: ButtonVariant,
  size: ButtonSize,
  disabled: boolean,
) => {
  const sz = SIZES[size];
  const look = {
    primary: {bg: c.appColor, fg: c.white, border: 'transparent'},
    secondary: {bg: c.cardColor, fg: c.primaryText, border: c.borderStrong},
    tonal: {bg: c.surface3, fg: c.primaryText, border: 'transparent'},
    ghost: {bg: 'transparent', fg: c.primaryText, border: 'transparent'},
    danger: {bg: 'transparent', fg: c.tone.danger.fg, border: c.tone.danger.border},
    dangerSolid: {bg: c.tone.danger.solid, fg: c.white, border: 'transparent'},
    onInk: {bg: c.white, fg: c.ink, border: 'transparent'},
    // A side action on a graphite bar: white outline and text, no fill.
    outlineOnInk: {bg: 'transparent', fg: c.white, border: 'rgba(255,255,255,0.55)'},
  }[variant];
  const off = disabled && variant !== 'ghost';
  const bg = off ? c.surface3 : look.bg;
  const fg = off ? c.textSubtle : look.fg;
  return {
    fg,
    button: {
      height: responsiveSize(sz.h),
      borderRadius: responsiveSize(sz.r),
      paddingHorizontal: responsiveSize(sz.padH),
      flexDirection: 'row' as const,
      alignItems: 'center' as const,
      justifyContent: 'center' as const,
      gap: responsiveSize(8),
      backgroundColor: bg,
      borderWidth: 1,
      borderColor: off ? 'transparent' : look.border,
    },
    label: {fontSize: responsiveSize(sz.font), fontWeight: '600' as const, color: fg},
  };
};
