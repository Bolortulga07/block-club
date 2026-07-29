// Erxes messenger configuration for Block Club.
// Centralized config — all erxes-related settings live here.

import type { ErxesMessengerConfig } from "../messenger/host/messengerConfig";
import type { ErxesCustomerIdentity } from "../messenger/core";

export const ERXES_CONFIG: ErxesMessengerConfig = {
  apiUrl: "https://blockclubapp.next.erxes.io/gateway/graphql",
  brandId: "ave5kEKknzxpjG5Gbcg4r",
  theme: {
    primaryColor: "#006B45",
    primaryForegroundColor: "#FFFFFF",
    backgroundColor: "#000000",
  },
};

/** Client Portal app token — sent as x-app-token header on all GraphQL requests. */
export const CLIENT_PORTAL_TOKEN =
  process.env.EXPO_PUBLIC_CLIENT_PORTAL_TOKEN ?? "";

/**
 * Build the customer identity object from authenticated user data.
 * Pass this into ERXES_CONFIG.customer after login.
 */
export const buildCustomerIdentity = (user: {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  erxesCustomerId?: string;
}): ErxesCustomerIdentity => ({
  erxesCustomerId: user.erxesCustomerId,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  phone: user.phone,
});
