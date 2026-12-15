// hooks/useSocketNotifications.ts - Enhanced version
import { useEffect, useCallback } from "react";
import { useDispatch } from "react-redux";
import { socketService } from "../services/socketServices";
import type { Notification } from "../components/notification/Notification";
import { 
  setUnreadCount, 
  addNotification, 
  setNotifications 
} from "../redux/slices/notificationSlice";
import { 
  incrementUnreadMessageCount,
  setUnreadMessageCount 
} from "../redux/slices/messageSlice";
import { toast } from "react-toastify";
import axiosClient from "../api/axiosClient";

export const useSocketNotifications = () => {
  const dispatch = useDispatch();

  const fetchInitialNotifications = useCallback(async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;

      const response = await axiosClient.get("/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        const notifications = response.data.notifications || [];
        dispatch(setNotifications(notifications));
        
        const unreadCount = notifications.filter((n: any) => !n.read).length;
        dispatch(setUnreadCount(unreadCount));
        
        console.log("📊 Initial notifications fetched:", notifications.length, "unread:", unreadCount);
      }
    } catch (err) {
      console.error("Error fetching initial notifications:", err);
    }
  }, [dispatch]);

  const handleNewNotification = useCallback((notification: Notification) => {
    console.log("📩 New notification received in hook:", notification);
    
    // Add notification to the store (this already handles count increment)
    dispatch(addNotification(notification));
    
    // Show toast notification based on type
    if (notification.type === "follow") {
      toast.success(`👤 ${notification.sender?.username} started following you`);
    } else if (notification.type === "follow_back") {
      toast.success(`👤 ${notification.sender?.username} followed you back`);
    } else if (notification.type === "like") {
      toast.success(`👍 ${notification.sender?.username} liked your post`);
    } else if (notification.type === "comment") {
      toast.info(`💬 ${notification.sender?.username} commented on your post`);
    } else if (notification.type === "message") {
      toast.info(`💬 ${notification.sender?.username}: ${notification.message}`);
    }
  }, [dispatch]);

  const handleNewMessage = useCallback((message: any) => {
    console.log("📨 New message received in hook:", message);
    
    // Only increment if message is not from current user
    const currentUserId = localStorage.getItem("userId");
    if (message.sender?._id !== currentUserId) {
      dispatch(incrementUnreadMessageCount());
      
      // Show toast for new message
      if (message.sender?.username) {
        toast.info(`💬 New message from ${message.sender.username}`);
      }
    }
  }, [dispatch]);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const userId = localStorage.getItem("userId");

    if (!token || !userId) {
      console.log("Skipping socket connection: Missing token or userId");
      return;
    }

    const connectSocket = async () => {
      try {
        console.log("🔄 Connecting to socket for notifications...");
        await socketService.connect(token, userId);
        
        if (socketService.isSocketConnected()) {
          socketService.joinUserRoom(userId);
          socketService.onNotification(handleNewNotification as any);
          socketService.onMessage(handleNewMessage);

          // Fetch initial data
          setTimeout(async () => {
            // Fetch initial notifications from API
            await fetchInitialNotifications();
            
            // Fallback: get counts from socket if API fails
            const socket = socketService.getSocket();
            if (socket) {
              socket.emit("getUnreadMessageCount", userId, (count: number) => {
                console.log("📨 Initial unread message count from socket:", count);
                if (typeof count === 'number') {
                  dispatch(setUnreadMessageCount(count));
                }
              });
            }
          }, 1000);
        }
      } catch (err) {
        console.error("❌ Socket connection error in hook:", err);
      }
    };

    // Connect immediately when component mounts
    connectSocket();

    // Cleanup function
    return () => {
      console.log("🧹 Cleaning up socket hook");
      socketService.offNotification(handleNewNotification as any);
      // Remove message listener
      const socket = socketService.getSocket();
      if (socket) {
        socket.off("newMessage", handleNewMessage);
      }
    };
  }, [dispatch, handleNewNotification, handleNewMessage, fetchInitialNotifications]);
};