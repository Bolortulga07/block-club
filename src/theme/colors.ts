// Block Club — global dark-theme tokens.

const colors = {
  /** Pure black, used for app background and safe-area. */
  background: '#000000',
  /** Dark surface / card backgrounds. */
  surface: '#151518',
  /** Slightly lighter surface for elevated cards. */
  surfaceAlt: '#1A1A1D',
  /** Border color for cards and dividers. */
  border: '#242428',
  /** Primary white text. */
  textPrimary: '#FFFFFF',
  /** Muted gray for subtitles / placeholders. */
  textSecondary: '#8E8E99',
  /** Accent green used for avatars, CTAs, underlines. */
  accent: '#006B45',
  /** Lighter accent green for hover / highlights. */
  accentLight: '#007A4D',
  /** Soft red for logout / danger actions. */
  danger: '#C0392B',
  /** Danger text — softer red. */
  dangerText: '#E74C3C',
  /** Input / bubble background. */
  inputBackground: '#1A1A1D',
  /** Message bubble (incoming). */
  bubbleBackground: '#2C2C30',
  /** Overlay dimming color for drawer backdrop. */
  overlay: 'rgba(0, 0, 0, 0.6)',
} as const;

export default colors;
export type Colors = typeof colors;
