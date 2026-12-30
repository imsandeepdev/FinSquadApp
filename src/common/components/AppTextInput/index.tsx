import * as React from 'react';
import {
  View,
  Pressable,
  Text,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

import { AppTextInputProps } from './types';
import { useTheme } from '../../utils/provider/themeProvider';
import { getStyles } from './styles';
import AppIcon from '../AppIcon';
import { useKeyboard } from '../../utils/provider/keyboardProvider';
import { useFormField } from '../../utils/provider/formFocusProvider';


const AppTextInput = React.forwardRef<TextInput, AppTextInputProps>(
  ({
    title = '',
    placeholder = '',
    leftIcon,
    leftIconSize = 22,
    leftIconColor,
    leftIconProps,
    rightIcon,
    rightIconSize = 22,
    rightIconColor ,
    rightIconProps,
    // The server refuses longer text; names (200) and addresses (300) set their own limit.
    maxLength = 2000,
    keyboardType = 'default',
    value,
    secureTextEntry,
    onChangeText,
    onFocus,
    onBlur,
    onSubmitEditing,
    rightOnPress,
    restInputTextProps,
    isError = false,
    errorMessage = '',
    showTitle = false,
    titleMessage = '',
    returnKeyType,
    autoCapitalize,
    rightLoading = false,
    prefix,
    suffix,
    helperText,
    helperTone = 'default',
    locked = false,
    required = false,
    optional = false,
    verified = false,
    multiline = false,
  },
  ref) => {
    const { theme: { themeColor } } = useTheme();
    const Style = getStyles(themeColor);
    const [focused, setFocused] = React.useState(false);
    const { notifyFocus } = useKeyboard();
    const field = useFormField({ enabled: !locked && !showTitle, filled: !!value, focus: () => field.node.current?.focus() });
    React.useImperativeHandle(ref, () => field.node.current);
    // "Next" moves to the next field, unless the screen handles the key itself or Enter is a new line.
    const chained = !onSubmitEditing && !multiline;
    const borderColor = isError
      ? themeColor.errorColor
      : focused
      ? themeColor.ink
      : themeColor.borderInput;
    const helperColor =
      helperTone === 'success' ? themeColor.tone.success.fg
      : helperTone === 'danger' ? themeColor.tone.danger.fg
      : themeColor.textMuted;

    return (
      <View style={Style.topView}>

        {title ? (
          <Text style={[Style.headerTitle]}>
            {title}
            {required ? <Text style={Style.required}> *</Text> : null}
            {optional ? <Text style={Style.optional}>{'   Optional'}</Text> : null}
          </Text>
        ) : null}

        {
        !showTitle ?
        <View
          style={[
            Style.mainView,
            multiline && Style.multiline,
            locked && Style.locked,
            { borderColor },
            focused && !isError && Style.focused,
          ]}>

          {/* LEFT ICON */}
          {leftIcon ? (
            <View style={Style.leftIconView} {...leftIconProps}>
              <Ionicons
                name={leftIcon}
                size={leftIconSize}
                color={leftIconColor || themeColor.textMuted}
              />
            </View>
          ) : null}

          {/* PREFIX (+91, ₹) */}
          {prefix ? (
            <View style={Style.prefix}>
              <Text style={Style.prefixText}>{prefix}</Text>
            </View>
          ) : null}

          {/* TEXT INPUT */}
          <View style={Style.flexView}>
            <TextInput
              ref={field.node}
              style={[Style.textInput, multiline && Style.multilineInput]}
              placeholder={placeholder}
              placeholderTextColor={themeColor.textSubtle}
              keyboardType={keyboardType}
              maxLength={maxLength}
              value={value}
              onChangeText={onChangeText}
              onFocus={() => {
                setFocused(true);
                notifyFocus();
                onFocus?.();
              }}
              onBlur={() => {
                setFocused(false);
                onBlur?.();
              }}
              secureTextEntry={secureTextEntry}
              onSubmitEditing={chained ? field.goNext : onSubmitEditing}
              returnKeyType={returnKeyType ?? (chained ? field.returnKeyType : undefined)}
              // 'submit' keeps the keyboard up between two text fields.
              submitBehavior={chained && field.returnKeyType === 'next' ? 'submit' : undefined}
              autoCapitalize={autoCapitalize as any}
              multiline={multiline}
              editable={!locked}
              {...restInputTextProps}
            />
          </View>

          {suffix ? <Text style={Style.suffix}>{suffix}</Text> : null}

          {/* RIGHT SIDE: spinner | lock | verified tick | icon button */}
          {rightLoading ? (
            <View style={Style.rightButton}>
              <ActivityIndicator size="small" color={themeColor.appColor} />
            </View>
          ) : locked ? (
            <View style={Style.rightButton}>
              <AppIcon name="lock" size={18} color={themeColor.textSubtle} />
            </View>
          ) : verified ? (
            <View style={Style.rightButton}>
              <AppIcon name="checkCircle" size={20} color={themeColor.tone.success.solid} />
            </View>
          ) : rightOnPress ? (
            <Pressable
              onPress={rightOnPress}
              style={({ pressed }) => [
                Style.rightButton,
                { opacity: pressed ? 0.5 : 1 },
              ]}
            >
              {rightIcon ? (
                <Ionicons
                  name={rightIcon}
                  size={rightIconSize}
                  color={rightIconColor || themeColor.textMuted}
                  {...rightIconProps}
                />
              ) : null}
            </Pressable>
          ) : null}

        </View>
        :
        <View style={[Style.showTitle_MainView]}>
          <View style={[Style.showTitle_bodyView]}>
            <View style={Style.showTitle_flexView}>
              <Text style={Style.showTitleText}>
                {titleMessage}
              </Text>
            </View>
          </View>
        </View>
        }
        {isError ? (
          <Text style={Style.errorText} numberOfLines={2}>{errorMessage}</Text>
        ) : helperText ? (
          <Text style={[Style.helperText, { color: helperColor }]}>{helperText}</Text>
        ) : null}
      </View>
    );
  }
);

export default AppTextInput;
