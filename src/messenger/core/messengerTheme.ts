// Shared visual tokens for the messenger UI. The brand color (primary) is
// overridden at runtime by the color resolved from the connect mutation's
// `uiOptions` (or by host theme overrides); the values here are only fallbacks.
// None of these are app-specific — adjust freely.

export const messengerTheme = {
  colors: {
    primary: '#5629b6',
    primaryForeground: '#FFFFFF',
    background: '#F4F5F7',
    surface: '#FFFFFF',
    border: '#E6E7EB',
    divider: '#EEF0F3',
    text: '#1F2024',
    mutedText: '#71717A',
    subtleText: '#9CA3AF',
    incomingBubble: '#FFFFFF',
    outgoingBubble: '#5629b6',
    incomingText: '#27272A',
    outgoingText: '#FFFFFF',
    inputBackground: '#FFFFFF',
    online: '#31C859',
    offline: '#C4C4C4',
    ring: '#FFFFFF',
    danger: '#EF4444',
    brandSecondary: '#2F1F69',
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
  },
  radius: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    bubble: 18,
    tail: 6,
    pill: 999,
  },
  shadow: {
    card: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 3,
      elevation: 1,
    },
    bubble: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 2,
      elevation: 1,
    },
    floating: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.18,
      shadowRadius: 10,
      elevation: 6,
    },
  },
} as const;

export type MessengerTheme = typeof messengerTheme;
