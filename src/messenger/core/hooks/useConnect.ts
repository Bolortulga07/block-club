/* eslint-disable react-hooks/exhaustive-deps */
// Run the `connect` mutation once per mount and surface the result. Persists
// the returned customerId to AsyncStorage when it changes.

import { useEffect, useState } from 'react';
import { useMutation } from '@apollo/client/react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { connect } from '../graphql/mutations';
import { MESSENGER_STORAGE_KEYS } from '../storage/keys';
import type {
  ConnectMutationResult,
  CustomerConnection,
} from '../types/internal';
import type {
  ErxesConnectResult,
  ErxesCustomerIdentity,
} from '../types/public';

type UseConnectArgs = {
  brandId: string;
  connection: CustomerConnection;
  customer: ErxesCustomerIdentity;
  onConnectionUpdate: (next: CustomerConnection) => void;
  enabled: boolean;
};

type UseConnectResult = {
  result: ErxesConnectResult | null;
  integrationId: string | undefined;
  loading: boolean;
  error: unknown;
};

export const useConnect = ({
  brandId,
  connection,
  customer,
  onConnectionUpdate,
  enabled,
}: UseConnectArgs): UseConnectResult => {
  const [run, { data, loading, error }] = useMutation<{
    widgetsMessengerConnect?: ErxesConnectResult;
  }>(connect);
  const [hasRun, setHasRun] = useState(false);

  useEffect(() => {
    if (!enabled || hasRun) {
      return;
    }
    setHasRun(true);

    (async () => {
      const res = (await run({
        variables: {
          integrationId: brandId,
          visitorId: connection.visitorId,
          cachedCustomerId: connection.cachedCustomerId,
          email: customer.email ?? null,
          isUser: Boolean(customer.email),
          phone: customer.phone ?? null,
          data: customer
            ? {
                firstName: customer.firstName,
                lastName: customer.lastName,
                primaryEmail: customer.email,
              }
            : null,
        },
      })) as ConnectMutationResult | null;

      const result = res?.data?.widgetsMessengerConnect;
      if (!result) {
        return;
      }
      const customerId = result.customerId ?? null;
      if (customerId !== connection.cachedCustomerId) {
        try {
          await AsyncStorage.setItem(
            MESSENGER_STORAGE_KEYS.cachedCustomerId,
            JSON.stringify(customerId)
          );
        } catch {
          // best-effort persistence
        }
        onConnectionUpdate({
          visitorId: connection.visitorId,
          cachedCustomerId: customerId,
        });
      }
    })().catch(() => {
      // errors surfaced via `error` below
    });
    // Run once per mount; do not depend on `connection` to avoid re-firing
    // connect on every customer update.
  }, [enabled]);

  const result = data?.widgetsMessengerConnect ?? null;
  return {
    result,
    integrationId: result?.integrationId,
    loading,
    error,
  };
};
/* eslint-enable react-hooks/exhaustive-deps */
