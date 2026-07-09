// Erxes messenger configuration for Block Club.
// Centralized config — all erxes-related settings live here.
// TODO: Move integrationId / apiUrl to env variables before production.

import type { ErxesMessengerConfig } from '../messenger/host/messengerConfig';

export const ERXES_CONFIG: ErxesMessengerConfig = {
  apiUrl: 'dent.next.erxes.io',
  brandId: 'mRugDycpAY52Ds3fQ6oBI',
  // TODO: Connect real customer identity after auth is implemented.
  // customer: {
  //   erxesCustomerId: '...',
  //   firstName: 'aa',
  //   lastName: 'cc',
  //   email: 'user@example.com',
  // },
  theme: {
    primaryColor: '#006B45',
    primaryForegroundColor: '#FFFFFF',
    backgroundColor: '#000000',
  },
};
