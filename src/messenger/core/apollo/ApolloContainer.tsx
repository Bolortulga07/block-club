// Apollo provider wrapper that builds and exposes the messenger's own client.
// Host code does not need to import this directly — `<ErxesMessenger>` mounts
// it internally.

import React, { useMemo } from 'react';
import { ApolloProvider } from '@apollo/client/react';

import { createMessengerApolloClient } from './createApolloClient';
import { normalizeApiUrl } from '../utils/endpoints';

type Props = {
  apiUrl: string;
  children: React.ReactNode;
};

const ApolloContainer = ({ apiUrl, children }: Props) => {
  const client = useMemo(() => {
    const endpoints = normalizeApiUrl(apiUrl);
    return createMessengerApolloClient({ endpoints });
  }, [apiUrl]);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
};

export default ApolloContainer;
