import React, { useContext } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import MessengerContext from '../context';
import { messengerTheme } from '../messengerTheme';

const isDarkHexColor = (color?: string): boolean => {
  if (!color || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
    return false;
  }
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
};

// A centered pill label with a hairline rule behind it, adapting to a light
// or dark chat background.
const DateSeparator = ({ label }: { label: string }) => {
  const ctx = useContext(MessengerContext);
  const backgroundColor = ctx?.backgroundColor;
  const dark = isDarkHexColor(backgroundColor);
  const lineColor = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.06)';
  const labelColor = dark
    ? 'rgba(255,255,255,0.72)'
    : messengerTheme.colors.mutedText;

  return (
    <View style={styles.row}>
      <View style={[styles.line, { backgroundColor: lineColor }]} />
      <Text style={[styles.label, { color: labelColor }]}>{label}</Text>
      <View style={[styles.line, { backgroundColor: lineColor }]} />
    </View>
  );
};

export default DateSeparator;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: messengerTheme.spacing.md,
  },
  line: { flex: 1, height: 1 },
  label: {
    marginHorizontal: messengerTheme.spacing.md,
    fontSize: 12,
    fontWeight: '500',
  },
});
