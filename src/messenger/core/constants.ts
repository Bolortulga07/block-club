// Default messenger copy mirrored from the erxes web SDK so the widget shows
// sensible greetings/fallbacks when the integration has none configured.

export enum WelcomeMessage {
  TITLE = 'Need help?',
  MESSAGE = 'Get help from our team.',
  AVAILABILITY_MESSAGE = "We'll get back to you as soon as possible.",
}

export enum InitialMessage {
  WELCOME = 'Welcome! How can we help you today?',
  AWAY = "We're currently offline. We'll get back to you as soon as possible.",
  THANK = 'Thank you for contacting us.',
}

/** Subdomain to use when socketUrl cannot be derived. */
export const FALLBACK_SOCKET_URL = 'ws://localhost:4000/graphql';

/** ms between WS reconnect attempts. */
export const WS_RETRY_DELAY_MS = 5000;
