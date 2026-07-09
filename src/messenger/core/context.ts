// Internal messenger context shared by the conversation screen and its child
// components. Populated by Widget. Host code should not import this directly.

import { createContext } from 'react';
import type { MessengerContextValue } from './types/internal';

const MessengerContext = createContext<MessengerContextValue | null>(null);

export default MessengerContext;
