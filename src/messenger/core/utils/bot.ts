// Helpers for distinguishing and rendering bot messages. `botData` may arrive as
// an array, a JSON string, or a single object depending on backend version.

import type { ErxesMessage } from '../types/public';

type BotDataItem = {
  text?: string;
  content?: string;
  [key: string]: unknown;
};

const normalizeBotData = (botData: unknown): BotDataItem[] => {
  if (Array.isArray(botData)) {
    return botData as BotDataItem[];
  }
  if (typeof botData === 'string') {
    try {
      const parsed = JSON.parse(botData);
      return Array.isArray(parsed) ? (parsed as BotDataItem[]) : [parsed];
    } catch {
      return [];
    }
  }
  if (botData && typeof botData === 'object') {
    return [botData as BotDataItem];
  }
  return [];
};

const valueToString = (value: unknown): string =>
  typeof value === 'string' ? value : '';

export const getBotMessageHtml = (message: ErxesMessage | undefined): string => {
  if (!message) {
    return '';
  }
  const botDataContent = normalizeBotData(message.botData)
    .map((item) => valueToString(item?.text) || valueToString(item?.content))
    .join('');

  if (botDataContent) {
    return botDataContent;
  }

  const content = valueToString(message.content);
  return content ? `<p>${content}</p>` : '';
};

export const isBotMessage = (message: ErxesMessage | undefined): boolean =>
  Boolean(message?.fromBot);

export const isOperatorMessage = (message: ErxesMessage | undefined): boolean =>
  Boolean(message) && !message?.customerId && !isBotMessage(message);
