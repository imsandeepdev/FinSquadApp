import { KeyboardTypeOptions } from "react-native";

export interface AppTextInputProps {
  title?: string;
  placeholder?: string;
  leftIcon?: string;
  leftIconSize?: number;
  leftIconColor?: string;
  leftIconProps?: any;
  rightIcon?: string;
  rightIconSize?: number;
  rightIconColor?: string;
  rightIconProps?: any;
  maxLength?: number;
  keyboardType?: KeyboardTypeOptions;
  value?: string;
  secureTextEntry?: boolean;

  // Events
  onChangeText?: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmitEditing?: () => void;

  // Right side button
  rightOnPress?: () => void;
  restInputTextProps?: any;
  isError?: boolean;
  errorMessage?: string;
  /** Shows a spinner instead of rightIcon inside the right-side button (e.g. while an async lookup is running). */
  rightLoading?: boolean;
  showTitle?: boolean;
  titleMessage?: string;
  returnKeyType?: any;
  autoCapitalize?: string;

  // --- design-kit additions (all optional; older screens are unaffected) ---
  /** Static text box before the input, e.g. "+91" or "₹". */
  prefix?: string;
  /** Text after the value inside the box, e.g. "yrs", "/ month". */
  suffix?: string;
  /** Muted (or toned) hint under the field. Hidden while isError. */
  helperText?: string;
  helperTone?: 'default' | 'success' | 'danger';
  /** Read-only, greyed, lock icon: identity fields after consent / eKYC. */
  locked?: boolean;
  /** Red asterisk after the label. */
  required?: boolean;
  /** Muted "Optional" after the label. */
  optional?: boolean;
  /** Green tick on the right (verified / valid format). */
  verified?: boolean;
  multiline?: boolean;
};

