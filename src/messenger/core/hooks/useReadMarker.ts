// Mark a conversation as read. Used on open, on incoming operator message,
// and after the active conversation renders.

import { useCallback } from 'react';
import { useMutation } from '@apollo/client/react';

import { widgetsReadConversationMessages } from '../graphql/mutations';

export const useReadMarker = (
  onAfterMark: () => void
): ((id?: string | null) => Promise<unknown>) => {
  const [run] = useMutation(widgetsReadConversationMessages);

  return useCallback(
    (id?: string | null) => {
      if (!id) {
        return Promise.resolve(null);
      }
      return run({ variables: { conversationId: id } })
        .then((res) => {
          onAfterMark();
          return res;
        })
        .catch((err) => {
          console.log('[messenger] mark read failed', err);
          return null;
        });
    },
    [run, onAfterMark]
  );
};
