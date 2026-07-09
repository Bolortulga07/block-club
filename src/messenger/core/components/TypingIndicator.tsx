import React, { useContext, useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

import MessengerContext from '../context';
import { messengerTheme } from '../messengerTheme';
import { BrainIcon } from './Icons';

const DARK_BUBBLE_COLOR = '#17171A';
const DARK_BUBBLE_TEXT = '#F4F4F5';
const DARK_MUTED_TEXT = '#A6A6B0';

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

const Dot = ({ delay, color }: { delay: number; color: string }) => {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, {
          toValue: 1,
          duration: 300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 0,
          duration: 300,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(600 - delay),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });
  const opacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 1],
  });

  return (
    <Animated.View
      style={[
        styles.dot,
        { backgroundColor: color, opacity, transform: [{ translateY }] },
      ]}
    />
  );
};

// AI typing indicator shown while the bot is preparing a response.
const TypingIndicator = () => {
  const ctx = useContext(MessengerContext);
  if (!ctx) {
    return null;
  }
  const { backgroundColor, bgColor } = ctx;
  const dark = isDarkColor(backgroundColor);
  const bubbleColor = dark ? DARK_BUBBLE_COLOR : messengerTheme.colors.incomingBubble;
  const typingTextColor = dark ? DARK_BUBBLE_TEXT : messengerTheme.colors.mutedText;
  const dotColor = dark ? DARK_MUTED_TEXT : messengerTheme.colors.subtleText;

  return (
    <View style={styles.row}>
      <View style={[styles.avatar, { backgroundColor: bgColor }]}>
        <BrainIcon color={messengerTheme.colors.primaryForeground} size={18} />
      </View>
      <View style={[styles.bubble, { backgroundColor: bubbleColor }]}>
        <Text style={[styles.typingText, { color: typingTextColor }]}>
          AI is typing
        </Text>
        <View style={styles.dotsRow}>
          <Dot delay={0} color={dotColor} />
          <Dot delay={150} color={dotColor} />
          <Dot delay={300} color={dotColor} />
        </View>
      </View>
    </View>
  );
};

export default TypingIndicator;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: messengerTheme.spacing.sm,
    alignSelf: 'flex-start',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    marginLeft: messengerTheme.spacing.sm,
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: messengerTheme.colors.incomingBubble,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: messengerTheme.radius.bubble,
    borderBottomLeftRadius: messengerTheme.radius.tail,
    ...messengerTheme.shadow.bubble,
  },
  typingText: {
    color: messengerTheme.colors.mutedText,
    fontSize: 13,
    fontWeight: '500',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 10,
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: messengerTheme.colors.subtleText,
  },
});
