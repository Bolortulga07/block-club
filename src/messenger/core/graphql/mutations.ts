// All GraphQL mutations used by the messenger. Centralized so changes (e.g.
// adapting to a backend version with a different field name) happen in one
// place.

import { gql } from '@apollo/client';

/** Establishes (or restores) the customer/visitor session. */
export const connect = gql`
  mutation connect(
    $integrationId: String!
    $visitorId: String
    $cachedCustomerId: String
    $email: String
    $isUser: Boolean
    $phone: String
    $code: String
    $data: JSON
    $companyData: JSON
  ) {
    widgetsMessengerConnect(
      integrationId: $integrationId
      visitorId: $visitorId
      cachedCustomerId: $cachedCustomerId
      email: $email
      isUser: $isUser
      phone: $phone
      code: $code
      data: $data
      companyData: $companyData
    ) {
      integrationId
      messengerData
      languageCode
      uiOptions
      customerId
      visitorId
      ticketConfig
      customer {
        _id
        firstName
        lastName
        phones
        emails
        __typename
      }
      __typename
    }
  }
`;

/** Sends a message. When conversationId is null the backend creates one. */
export const widgetsInsertMessage = gql`
  mutation WidgetsInsertMessage(
    $integrationId: String!
    $customerId: String
    $visitorId: String
    $conversationId: String
    $contentType: String
    $message: String
    $attachments: [AttachmentInput]
  ) {
    widgetsInsertMessage(
      integrationId: $integrationId
      customerId: $customerId
      visitorId: $visitorId
      conversationId: $conversationId
      contentType: $contentType
      message: $message
      attachments: $attachments
    ) {
      _id
      conversationId
      customerId
      user {
        _id
        details {
          avatar
          fullName
          __typename
        }
        __typename
      }
      content
      createdAt
      internal
      fromBot
      contentType
      engageData {
        content
        kind
        sentAs
        messageId
        brandId
        __typename
      }
      botData
      messengerAppData
      attachments {
        url
        name
        size
        type
        __typename
      }
      __typename
    }
  }
`;

/** Marks operator messages in a conversation as read. */
export const widgetsReadConversationMessages = gql`
  mutation widgetsReadConversationMessages($conversationId: String) {
    widgetsReadConversationMessages(conversationId: $conversationId)
  }
`;

/** Optional analytics/presence ping. Safe to omit if not used. */
export const widgetsSaveBrowserInfo = gql`
  mutation widgetsSaveBrowserInfo(
    $customerId: String
    $visitorId: String
    $browserInfo: JSON!
  ) {
    widgetsSaveBrowserInfo(
      customerId: $customerId
      visitorId: $visitorId
      browserInfo: $browserInfo
    ) {
      _id
      conversationId
      customerId
      content
      createdAt
      __typename
    }
  }
`;
