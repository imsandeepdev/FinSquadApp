import React, { useState } from 'react';
import { AppTextInput } from '../../../../common/components';
import { AppTextInputProps } from '../../../../common/components/AppTextInput/types';

type Props = AppTextInputProps & {
  /** What to show once the field loses focus ("98XXX X4310"). Return the value itself while it is incomplete. */
  mask: (value: string) => string;
  /** Force the real value (eye toggle). */
  revealed?: boolean;
};

/** Identity numbers are shown masked and only readable while the agent is typing them. */
const MaskedInput: React.FC<Props> = ({ mask, revealed, value = '', maxLength, ...rest }) => {
  const [focused, setFocused] = useState(false);
  return (
    <AppTextInput
      {...rest}
      value={revealed || focused ? value : mask(value)}
      // Android truncates programmatic text to maxLength, and "98XXX X4310" is longer than the 10 digits.
      maxLength={focused ? maxLength : undefined}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    />
  );
};

export default MaskedInput;
