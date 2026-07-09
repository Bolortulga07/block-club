// Build a fresh Apollo client for the messenger. Kept separate from any host
// Apollo client — the messenger uses cookie-based session scoping
// (`credentials: 'include'`) and MUST NOT receive the host's bearer token.
//
// This module targets Apollo Client v4 (separate `@apollo/client/react`
// entrypoint, `ApolloLink.split`, `ApolloLink.from`). On v3 import hooks from
// `@apollo/client` and use `split`/`from` from `@apollo/client` too.

import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  type DefaultOptions,
} from '@apollo/client';
import { onError } from '@apollo/client/link/error';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';

import { FALLBACK_SOCKET_URL, WS_RETRY_DELAY_MS } from '../constants';
import type { NormalizedEndpoints } from '../utils/endpoints';

export type CreateMessengerApolloClientOptions = {
  endpoints: NormalizedEndpoints;
};

const defaultOptions: DefaultOptions = {
  watchQuery: { fetchPolicy: 'network-only' },
  query: { fetchPolicy: 'network-only' },
};

export const createMessengerApolloClient = ({
  endpoints,
}: CreateMessengerApolloClientOptions): any => {
  const wsLink = new GraphQLWsLink(
    createClient({
      url: endpoints.wsUrl || FALLBACK_SOCKET_URL,
      retryAttempts: 1000,
      retryWait: async () => {
        await new Promise((resolve) => setTimeout(resolve, WS_RETRY_DELAY_MS));
      },
    })
  );

  const errorLink = onError((errorContext) => {
    const { networkError, graphQLErrors } = errorContext as {
      networkError?: Error;
      graphQLErrors?: ReadonlyArray<Error>;
    };
    if (networkError) {
      console.log('[messenger] network error', networkError);
    }
    if (graphQLErrors) {
      console.log('[messenger] graphQL errors', graphQLErrors);
    }
  });

  const httpLink = new HttpLink({
    uri: endpoints.httpUrl,
    credentials: 'include',
  });

  const splitLink = ApolloLink.split(
    ({ query }) => {
      const definition = getMainDefinition(query);
      return (
        definition.kind === 'OperationDefinition' &&
        definition.operation === 'subscription'
      );
    },
    wsLink,
    ApolloLink.from([errorLink, httpLink])
  );

  return new ApolloClient({
    link: splitLink,
    cache: new InMemoryCache({
      typePolicies: {
        UserDetailsType: { merge: true },
      },
    }),
    defaultOptions,
  });
};
