import { gql } from '@apollo/client';

// Fires for every new message in a conversation. De-duplicate by message _id
// before inserting into the cache.
export const conversationMessageInserted = gql`
  subscription conversationMessageInserted($_id: String!) {
    conversationMessageInserted(_id: $_id) {
      _id
      conversationId
      customerId
      userId
      isCustomerRead
      user {
        _id
        details {
          avatar
          fullName
          description
          location
          position
          shortName
        }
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
      }
      botData
      messengerAppData
      attachments {
        url
        name
        size
        type
      }
    }
  }
`;

// Bot typing indicator. Payload may be a boolean or an object with a `typing`
// field depending on backend version — the consumer normalizes both.
export const conversationBotTypingStatus = gql`
  subscription conversationBotTypingStatus($_id: String!) {
    conversationBotTypingStatus(_id: $_id)
  }
`;

// Customer-wide signal that an admin/operator message arrived. Used to refresh
// unread counts and to let the host surface an in-app/push notification.
export const adminMessageInserted = gql`
  subscription conversationAdminMessageInserted($customerId: String) {
    conversationAdminMessageInserted(customerId: $customerId) {
      unreadCount
    }
  }
`;
