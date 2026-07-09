import { gql } from '@apollo/client';

// Conversation list for the connected customer/visitor. Drives unread counts
// and the host conversation list.
export const widgetsConversations = gql`
  query widgetsConversations(
    $integrationId: String!
    $customerId: String
    $visitorId: String
  ) {
    widgetsConversations(
      integrationId: $integrationId
      customerId: $customerId
      visitorId: $visitorId
    ) {
      _id
      content
      createdAt
      participatedUsers {
        _id
        details {
          avatar
          fullName
          shortName
          __typename
        }
        __typename
      }
      messages {
        _id
        content
        createdAt
        customerId
        userId
        isCustomerRead
        fromBot
        botData
        user {
          _id
          details {
            avatar
            fullName
            shortName
            __typename
          }
          __typename
        }
        __typename
      }
      __typename
    }
  }
`;

// Full message thread for a single conversation. Drives ConversationDetail.
export const widgetsConversationDetail = gql`
  query widgetsConversationDetail($_id: String, $integrationId: String!) {
    widgetsConversationDetail(_id: $_id, integrationId: $integrationId) {
      _id
      messages {
        _id
        conversationId
        customerId
        user {
          _id
          details {
            avatar
            fullName
            description
            location
            position
            shortName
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
      operatorStatus
      isOnline
      supporters {
        _id
        details {
          avatar
          fullName
          shortName
          __typename
        }
        __typename
      }
      participatedUsers {
        _id
        details {
          avatar
          fullName
          shortName
          description
          position
          location
        }
        links
      }
      persistentMenus
      __typename
    }
  }
`;
