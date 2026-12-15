// utils/deletedUserUtils.ts
import { toast } from "react-toastify";

// Set to keep track of deleted user IDs
const deletedUserIds = new Set<string>();

/**
 * Mark a user as deleted
 */
export const markUserAsDeleted = (userId: string, username?: string) => {
  deletedUserIds.add(userId);
  console.log(`🗑️ User marked as deleted: ${username || userId}`);
};

/**
 * Check if a user is deleted
 */
export const isUserDeleted = (userId: string): boolean => {
  return deletedUserIds.has(userId);
};

/**
 * Remove a user from the deleted list (in case of restoration)
 */
export const unmarkUserAsDeleted = (userId: string) => {
  deletedUserIds.delete(userId);
};

/**
 * Filter out deleted users from an array of users
 */
export const filterDeletedUsers = <T extends { _id?: string; userId?: string; id?: string }>(
  users: T[]
): T[] => {
  return users.filter(user => {
    const id = user._id || user.userId || user.id;
    return id && !isUserDeleted(id);
  });
};

/**
 * Filter out notifications from deleted users
 */
export const filterDeletedUserNotifications = <T extends { sender?: { _id: string } }>(
  notifications: T[]
): T[] => {
  return notifications.filter(notification => {
    const senderId = notification.sender?._id;
    return senderId && !isUserDeleted(senderId);
  });
};

/**
 * Filter out messages from deleted users
 */
export const filterDeletedUserMessages = <T extends { sender?: string; senderId?: string }>(
  messages: T[]
): T[] => {
  return messages.filter(message => {
    const senderId = message.sender || message.senderId;
    return senderId && !isUserDeleted(senderId);
  });
};

/**
 * Filter out conversations with deleted users
 */
export const filterDeletedUserConversations = <T extends { participants?: string[]; userId?: string }>(
  conversations: T[]
): T[] => {
  return conversations.filter(conversation => {
    if (conversation.participants) {
      // Check if any participant is deleted
      return !conversation.participants.some(participantId => isUserDeleted(participantId));
    }
    if (conversation.userId) {
      return !isUserDeleted(conversation.userId);
    }
    return true;
  });
};

/**
 * Update follower/following counts by removing deleted users
 */
export const updateCountsForDeletedUsers = (
  _originalCount: number,
  userList: Array<{ _id: string }>
): number => {
  const validUsers = filterDeletedUsers(userList);
  return Math.max(0, validUsers.length);
};

/**
 * Show notification when a user is deleted
 */
export const showUserDeletionNotification = (username: string, context: string = "general") => {
  const messages = {
    general: `${username} has deleted their account`,
    chat: `${username} has deleted their account. Conversation removed.`,
    profile: `${username} has deleted their account. Removed from connections.`,
    notification: `Notifications from ${username} have been removed.`
  };
  
  toast.info(messages[context as keyof typeof messages] || messages.general);
};

/**
 * Clean up deleted user data from localStorage
 */
export const cleanupDeletedUserData = (deletedUserId: string) => {
  try {
    // Clean up any cached user data
    const cachedUsers = localStorage.getItem('cachedUsers');
    if (cachedUsers) {
      const users = JSON.parse(cachedUsers);
      const filteredUsers = users.filter((user: any) => user._id !== deletedUserId);
      localStorage.setItem('cachedUsers', JSON.stringify(filteredUsers));
    }

    // Clean up any cached conversations
    const cachedConversations = localStorage.getItem('cachedConversations');
    if (cachedConversations) {
      const conversations = JSON.parse(cachedConversations);
      const filteredConversations = conversations.filter((conv: any) => 
        !conv.participants?.includes(deletedUserId) && conv.userId !== deletedUserId
      );
      localStorage.setItem('cachedConversations', JSON.stringify(filteredConversations));
    }

    // Clean up any cached notifications
    const cachedNotifications = localStorage.getItem('cachedNotifications');
    if (cachedNotifications) {
      const notifications = JSON.parse(cachedNotifications);
      const filteredNotifications = notifications.filter((notif: any) => 
        notif.sender?._id !== deletedUserId
      );
      localStorage.setItem('cachedNotifications', JSON.stringify(filteredNotifications));
    }

  } catch (error) {
    console.error('Error cleaning up deleted user data from localStorage:', error);
  }
};

/**
 * Initialize deleted user tracking from socket events
 */
export const initializeDeletedUserTracking = (socketService: any) => {
  const handleUserAccountDeleted = (data: { deletedUserId: string; deletedUsername: string }) => {
    markUserAsDeleted(data.deletedUserId, data.deletedUsername);
    cleanupDeletedUserData(data.deletedUserId);
    showUserDeletionNotification(data.deletedUsername);
  };

  const handleUserDeleted = (data: { deletedUserId: string; deletedUsername: string }) => {
    markUserAsDeleted(data.deletedUserId, data.deletedUsername);
    cleanupDeletedUserData(data.deletedUserId);
  };

  socketService.onUserAccountDeleted(handleUserAccountDeleted);
  socketService.onUserDeleted(handleUserDeleted);

  return () => {
    socketService.offUserAccountDeleted(handleUserAccountDeleted);
    socketService.offUserDeleted(handleUserDeleted);
  };
};

/**
 * Get all deleted user IDs (for debugging)
 */
export const getDeletedUserIds = (): string[] => {
  return Array.from(deletedUserIds);
};

/**
 * Clear all deleted user tracking (for testing/reset)
 */
export const clearDeletedUserTracking = () => {
  deletedUserIds.clear();
};
