import React, { useContext } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import MessengerContext from '../context';
import { messengerTheme } from '../messengerTheme';
import { BrainIcon } from './Icons';

const DARK_BUBBLE_COLOR = '#17171A';
const DARK_BUBBLE_TEXT = '#F4F4F5';

const isDarkColor = (color?: string): boolean => {
  if (!color) {
    return false;
  }
  const normalized = color.trim().toLowerCase();
  if (normalized === 'black') {
    return true;
  }
  if (!/^#[0-9a-f]{6}$/.test(normalized)) {
    return false;
  }
  const r = parseInt(normalized.slice(1, 3), 16);
  const g = parseInt(normalized.slice(3, 5), 16);
  const b = parseInt(normalized.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
};

// An incoming-style bubble shown at the very top of a conversation.
//
// The avatar uses the brand logo resolved from the connect uiOptions
// (logoUrl) or an optional host-provided `logoSource`. When neither is present
// it falls back to an icon on a brand-colored circle, so the template ships
// without any bundled image asset.
const WelcomeMessage = ({ content }: { content?: string }) => {
  const ctx = useContext(MessengerContext);
  if (!ctx) {
    return null;
  }
  const { logoUrl, logoSource, bgColor, backgroundColor } = ctx;
  const dark = isDarkColor(backgroundColor);
  const bubbleColor = dark ? DARK_BUBBLE_COLOR : messengerTheme.colors.incomingBubble;
  const textColor = dark ? DARK_BUBBLE_TEXT : messengerTheme.colors.incomingText;

  if (!content) {
    return null;
  }

  const imageSource = logoUrl ? { uri: logoUrl } : logoSource;

  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: bgColor }]}>
        {imageSource ? (
          <Image source={imageSource} style={styles.logo} resizeMode="contain" />
        ) : (
          <BrainIcon color={messengerTheme.colors.primaryForeground} size={18} />
        )}
      </View>
      <View style={[styles.bubble, { backgroundColor: bubbleColor }]}>
        <Text style={[styles.text, { color: textColor }]}>{content}</Text>
      </View>
    </View>
  );
};

export default WelcomeMessage;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: messengerTheme.spacing.md,
    maxWidth: '82%',
    alignSelf: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: 20, height: 20 },
  bubble: {
    marginLeft: messengerTheme.spacing.sm,
    backgroundColor: messengerTheme.colors.incomingBubble,
    paddingHorizontal: messengerTheme.spacing.md,
    paddingVertical: 8,
    borderRadius: messengerTheme.radius.bubble,
    borderBottomLeftRadius: messengerTheme.radius.tail,
    flexShrink: 1,
    ...messengerTheme.shadow.bubble,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: messengerTheme.colors.incomingText,
  },
});
