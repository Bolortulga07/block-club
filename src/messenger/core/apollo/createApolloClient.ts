// Build a fresh Apollo client for the messenger. Adds x-app-token header
// for erxes Client Portal auth on all HTTP and WebSocket requests.

import {
  ApolloClient,
  ApolloLink,
  HttpLink,
  InMemoryCache,
  type DefaultOptions,
} from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { onError } from "@apollo/client/link/error";
import { GraphQLWsLink } from "@apollo/client/link/subscriptions";
import { getMainDefinition } from "@apollo/client/utilities";
import { createClient } from "graphql-ws";

import { CLIENT_PORTAL_TOKEN } from "../../../config/erxes";
import { FALLBACK_SOCKET_URL, WS_RETRY_DELAY_MS } from "../constants";
import type { NormalizedEndpoints } from "../utils/endpoints";

export type CreateMessengerApolloClientOptions = {
  endpoints: NormalizedEndpoints;
};

const defaultOptions: DefaultOptions = {
  watchQuery: { fetchPolicy: "network-only" },
  query: { fetchPolicy: "network-only" },
};

export const createMessengerApolloClient = ({
  endpoints,
}: CreateMessengerApolloClientOptions): any => {
  // Auth link — injects x-app-token header on every HTTP request
  const authLink = setContext((_, { headers }) => ({
    headers: {
      ...headers,
      "x-app-token": CLIENT_PORTAL_TOKEN,
    },
  }));

  const wsLink = new GraphQLWsLink(
    createClient({
      url: endpoints.wsUrl || FALLBACK_SOCKET_URL,
      retryAttempts: 1000,
      retryWait: async () => {
        await new Promise((resolve) => setTimeout(resolve, WS_RETRY_DELAY_MS));
      },
      connectionParams: () => ({
        headers: {
          "x-app-token": CLIENT_PORTAL_TOKEN,
        },
      }),
    }),
  );

  const errorLink = onError((errorContext) => {
    const { networkError, graphQLErrors } = errorContext as {
      networkError?: Error;
      graphQLErrors?: ReadonlyArray<Error>;
    };
    if (networkError) {
      console.log("[messenger] network error", networkError);
    }
    if (graphQLErrors) {
      console.log("[messenger] graphQL errors", graphQLErrors);
    }
  });

  const httpLink = new HttpLink({
    uri: endpoints.httpUrl,
    credentials: "include",
  });

  const splitLink = ApolloLink.split(
    ({ query }) => {
      const definition = getMainDefinition(query);
      return (
        definition.kind === "OperationDefinition" &&
        definition.operation === "subscription"
      );
    },
    wsLink,
    ApolloLink.from([errorLink, authLink.concat(httpLink)]),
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
