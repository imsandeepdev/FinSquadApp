import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import AppIcon from '../AppIcon';
import { useTheme } from '../../utils/provider/themeProvider';
import { responsiveSize as rs } from '../../res';

interface Props {
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  /** Node at the right edge (filter button). */
  right?: React.ReactNode;
}

const SearchBar: React.FC<Props> = ({ value, onChangeText, placeholder = 'Search', right }) => {
  const { theme: { themeColor: c } } = useTheme();
  return (
    <View style={[styles.box, { backgroundColor: c.cardColor, borderColor: c.borderInput }]}>
      <AppIcon name="search" size={20} color={c.textMuted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        autoCorrect={false}
        style={[styles.input, { color: c.primaryText }]}
      />
      {right}
    </View>
  );
};

const styles = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: rs(10), height: rs(48), paddingHorizontal: rs(12), borderRadius: rs(10), borderWidth: 1 },
  input: { flex: 1, fontSize: rs(15), paddingVertical: 0 },
});

export default SearchBar;
