import { useMemo } from "react";
import { useGetMessagesQuery, useGetUserByIdQuery } from "../services/messageApi";
import { skipToken } from "@reduxjs/toolkit/query";

// utils/userUtils.ts
export const useOtherUserInfo = (conversationId: string | null) => {
  const { data: messagesResponse } = useGetMessagesQuery(
    conversationId ? { receiverId: conversationId } : skipToken,
    { skip: !conversationId }
  );

  const { data: userResponse } = useGetUserByIdQuery(conversationId || '', {
    skip: !conversationId,
  });

  const otherUserInfo = useMemo(() => {
    // Priority 1: From messages API
    if (messagesResponse?.success && messagesResponse.otherUser) {
      return messagesResponse.otherUser;
    }
    
    // Priority 2: From user API
    if (userResponse?.success) {
      return {
        _id: conversationId!,
        username: userResponse.username,
        fullname: userResponse.fullname,
        profilePicture: userResponse.profilePicture
      };
    }
    
    return null;
  }, [messagesResponse, userResponse, conversationId]);

  return otherUserInfo;
};