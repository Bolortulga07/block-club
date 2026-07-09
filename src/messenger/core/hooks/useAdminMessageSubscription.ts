// Subscribe to the customer-wide "admin/operator message arrived" signal.
// Refreshes unread counts and forwards the message to the host.

import { useEffect } from 'react';
import { useApolloClient } from '@apollo/client/react';

import { adminMessageInserted } from '../graphql/subscriptions';
import type { ErxesMessage } from '../types/public';

export const useAdminMessageSubscription = ({
  customerId,
  onMessage,
  onRefresh,
}: {
  customerId?: string | null;
  onMessage?: (message: ErxesMessage) => void;
  onRefresh: () => void;
}) => {
  const client = useApolloClient();

  useEffect(() => {
    if (!customerId) {
      return;
    }
    const observable = client.subscribe({
      query: adminMessageInserted,
      variables: { customerId },
      fetchPolicy: 'network-only',
    });
    const sub = observable.subscribe({
      next: (payload) => {
        const data = (payload as { data?: unknown }).data as
          | { adminMessageInserted?: ErxesMessage }
          | undefined;
        const message = data?.adminMessageInserted;
        if (message && onMessage) {
          onMessage(message);
        }
        onRefresh();
      },
      error: (err: unknown) => {
        console.log('[messenger] admin message subscription error', err);
      },
    });
    return () => sub.unsubscribe();
  }, [client, customerId, onMessage, onRefresh]);
};
