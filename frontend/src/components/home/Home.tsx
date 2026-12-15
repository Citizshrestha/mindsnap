import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
// import { useLocation, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import MaleAvatar from "../../../public/images/Male Avatar.png";
import FemaleAvatar from "../../../public/images/Female Avatar.webp";
import DefaultAvatar from "../../../public/images/default.jpg";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";
import {
  setProfilePicture,
  setFullName,
  setUsername,
  setGender,
} from "../../redux/slices/userSlice";
import axiosClient from "../../api/axiosClient";
import { editPost } from "../../api/posts";
import type { RootState } from "../../redux/store";
import {
  FaRegCommentDots,
  FaShare,
  FaEllipsisV,
  FaVideo,
  FaPaperPlane,
  FaSmile,
  FaReply,
  FaCaretDown,
  FaCaretUp,
  FaTrash,
} from "react-icons/fa";
import { BiSolidLike } from "react-icons/bi";
import { useDispatch, useSelector } from "react-redux";
import HashtagList from "../HashtagList/HashtagList";
import Story from "../../components/story/Story";
import { socketService } from "../../services/socketServices";
import { useSocketNotifications } from "../../hooks/useSocketNotifications";

export interface Post {
  id: string;
  name: string;
  username: string;
  time: string;
  caption: string;
  likes: number;
  comments: number;
  shares: number;
  profilePicture: string;
  media: {
    type: "image" | "video" | "audio" | "file";
    url: string;
    name?: string;
  } | null;
  userId: string;
  userReaction: string | null;
  reactionCounts?: {
    [key: string]: number;
  };
}

interface Emoji {
  native: string;
  id: string;
}

interface Comment {
  _id: string;
  user: {
    _id: string;
    username: string;
    profilePicture: string;
  };
  content: string;
  createdAt: string;
  likes: string[];
  replies?: Reply[];
  replyCount?: number;
}

interface Reply {
  _id: string;
  user: {
    _id: string;
    username: string;
    profilePicture: string;
  };
  content: string;
  createdAt: string;
  likes: string[];
  parentComment?: string;
}

interface CommentState {
  [key: string]: {
    content: string;
    showInput: boolean;
    comments: Comment[];
    isSubmitting: boolean;
    showCommentEmojiPicker: boolean;
    replyingTo: string | null;
    replyContent: string;
    showReplyEmojiPicker: string | null;
    expandedReplies: { [commentId: string]: boolean };
  };
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: "spring" as const,
      stiffness: 100,
      damping: 12
    }
  }
};

// const scaleVariants = {
//   hidden: { opacity: 0, scale: 0.8 },
//   visible: {
//     opacity: 1,
//     scale: 1,
//     transition: {
//       type: "spring",
//       stiffness: 200,
//       damping: 15
//     }
//   }
// };

const slideInVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      type: "spring" as const,
      stiffness: 150,
      damping: 15
    }
  }
};

// const fadeInVariants = {
//   hidden: { opacity: 0 },
//   visible: {
//     opacity: 1,
//     transition: {
//       duration: 0.3,
//       ease: "easeOut"
//     }
//   }
// };

// const hoverScale = {
//   scale: 1.02,
//   transition: {
//     type: "spring",
//     stiffness: 300,
//     damping: 15
//   }
// };

// const tapScale = {
//   scale: 0.98
// };

const Home = () => {
  const dispatch = useDispatch();
  useSocketNotifications();

  const {
    profilePicture,
    fullname,
    gender,
    _id: currentUserId,
  } = useSelector((state: RootState) => state.user);


  const [posts, setPosts] = useState<Post[]>([]);
  const [showPostOptions, setShowPostOptions] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [emojiPickerPosition, setEmojiPickerPosition] = useState({ top: 0, left: 0 });
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editMedia, setEditMedia] = useState<File | null>(null);
  const [hashtagRefreshKey, setHashtagRefreshKey] = useState(0);
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null);
  const [selectedMediaType, setSelectedMediaType] = useState<
    "image" | "video" | null
  >(null);
  const [showReactionOptions, setShowReactionOptions] = useState<{
    [key: string]: boolean;
  }>({});
  const [showOptionsMenu, setShowOptionsMenu] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(
    null
  );
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const emojiPickerRef = useRef<HTMLDivElement>(null);
  const emojiButtonRef = useRef<HTMLButtonElement>(null);
  const commentEmojiPickerRef = useRef<HTMLDivElement>(null);
  const replyEmojiPickerRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const optionsMenuRef = useRef<HTMLDivElement>(null);
  const [commentStates, setCommentStates] = useState<CommentState>({});
  const [expandedComments, setExpandedComments] = useState<{
    [key: string]: boolean;
  }>({});

  // Function to get reaction icon based on reaction type
  const getReactionIcon = (reactionType: string) => {
    switch (reactionType) {
      case "love":
        return "❤️";
      case "haha":
        return "😂";
      case "wow":
        return "😮";
      case "sad":
        return "😢";
      case "angry":
        return "😠";
      default:
        return "👍"; // Default to like
    }
  };

  const handleCommentLike = async (postId: string, commentId: string) => {
    try {
      const response = await axiosClient.post(
        `/api/comments/posts/${postId}/comments/${commentId}/like`,
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        }
      );

      setCommentStates((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          comments: prev[postId]?.comments.map((comment) =>
            comment._id === commentId
              ? { ...comment, likes: response.data.likes }
              : comment
          ),
        },
      }));

      // Send comment like notification
      const comment = commentStates[postId]?.comments.find(
        (c) => c._id === commentId
      );
      if (comment && comment.user._id !== currentUserId) {
        const userState = {
          user: {
            username: fullname || "User",
            profilePicture: profilePicture || "",
            _id: currentUserId,
          },
        };
        localStorage.setItem("userState", JSON.stringify(userState));

        socketService.sendCommentLikeNotification({
          recipientId: comment.user._id,
          senderId: currentUserId,
          targetType: "Comment",
          targetId: commentId,
          type: "like",
        });
      }

      toast.success("Comment like toggled successfully!");
    } catch (error) {
      console.error("Error liking comment:", error);
      toast.error("Failed to like comment");
    }
  };

  // Add socket connection on component mount
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    const userId = localStorage.getItem("userId") || currentUserId;

    if (token && userId) {
      socketService.connect(token, userId).catch((error) => {
        console.error("Socket connection failed:", error);
      });
    }

    return () => {
      if (socketService.isSocketConnected()) {
        socketService.disconnect();
      }
    };
  }, [currentUserId]);

  // Handle user account deletion events
  useEffect(() => {
    const handleUserAccountDeleted = (data: { deletedUserId: string; deletedUsername: string; message: string }) => {
      console.log(`🗑️ User account deleted globally: ${data.deletedUsername}`);
      
      // Show notification
      toast.info(data.message);
      
      // Remove posts from deleted user
      setPosts(prevPosts => prevPosts.filter(post => post.userId !== data.deletedUserId));
      
      // Trigger hashtag refresh to update counts
      setHashtagRefreshKey(prev => prev + 1);
    };

    // Add listener
    socketService.onUserAccountDeleted(handleUserAccountDeleted);

    return () => {
      // Cleanup listener
      socketService.offUserAccountDeleted(handleUserAccountDeleted);
    };
  }, []);

  const getAvatarByGender = (gender: string) => {
    if (gender?.toLowerCase() === "male") return MaleAvatar;
    else if (gender?.toLowerCase() === "female") return FemaleAvatar;
    else return DefaultAvatar;
  };

  const handleCommentChange = (postId: string, content: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...(prev[postId] || {
          comments: [],
          isSubmitting: false,
          showCommentEmojiPicker: false,
          replyingTo: null,
          replyContent: "",
          showReplyEmojiPicker: null,
          expandedReplies: {},
        }),
        content,
      },
    }));
  };

  const handleReplyChange = (postId: string, commentId: string, content: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        replyContent: content,
        replyingTo: commentId,
      },
    }));
  };

const handleSubmitComment = async (postId: string) => {
  try {
    console.log("=== SUBMITTING COMMENT DEBUG ===");
    console.log("Post ID:", postId);
    console.log("Comment content:", commentStates[postId]?.content);

    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        isSubmitting: true,
      },
    }));

    const response = await axiosClient.post(
      `/api/comments/posts/${postId}/comments`,
      { content: commentStates[postId]?.content },
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    console.log("Comment response:", response.data);

    if (response.data) {
      setPosts((prevPosts) => {
        const updatedPosts = prevPosts.map((post) => {
          if (post.id === postId) {
            const newCommentCount = post.comments + 1;
            console.log(`Updating post ${postId} comments from ${post.comments} to ${newCommentCount}`);
            return { ...post, comments: newCommentCount };
          }
          return post;
        });
        return updatedPosts;
      });

      // Add the new comment to the state
      setCommentStates((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          content: "",
          showInput: false,
          showCommentEmojiPicker: false,
          comments: [
            { ...response.data, likes: [], replies: [], replyCount: 0 },
            ...(prev[postId]?.comments || []),
          ],
          isSubmitting: false,
        },
      }));

      // Send comment notification with proper message
      const post = posts.find((p) => p.id === postId);
      if (post && post.userId !== currentUserId) {
        const userState = {
          user: {
            username: fullname || "User",
            profilePicture: profilePicture || "",
            _id: currentUserId,
          },
        };
        localStorage.setItem("userState", JSON.stringify(userState));

        // FIX: Use the correct notification function with proper message
        socketService.sendCommentNotification({
          recipientId: post.userId,
          senderId: currentUserId,
          targetType: "Post",
          targetId: postId,
          type: "comment",
          message: `${fullname || 'Someone'} commented on your post: "${commentStates[postId]?.content?.substring(0, 50)}${commentStates[postId]?.content && commentStates[postId].content.length > 50 ? '...' : ''}"`
        });
      }

      toast.success("Comment added successfully!");
    }
  } catch (error: unknown) { 
    console.error("Error adding comment:", error);
    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as { response?: { data?: { message?: string }; status?: number } };
      console.error("Error response data:", axiosError.response?.data);
      console.error("Error response status:", axiosError.response?.status);
      toast.error(axiosError.response?.data?.message || "Failed to add comment");
    } else if (error && typeof error === 'object' && 'request' in error) {
      console.error("Error request:", error);
      toast.error("Network error. Please check your connection.");
    } else {
      console.error("Error message:", error);
      toast.error("Failed to add comment");
    }

    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        isSubmitting: false,
      },
    }));
  }
};

  // For adding a reply
const handleSubmitReply = async (postId: string, commentId: string) => {
  try {
    const replyContent = commentStates[postId]?.replyContent;
    if (!replyContent?.trim()) return;

    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        isSubmitting: true,
      },
    }));

    const response = await axiosClient.post(
      `/api/comments/posts/${postId}/comments/${commentId}/replies`,
      { content: replyContent },
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    if (response.data) {
      // FIX: Update the post's comment count BEFORE updating the comment state
      setPosts((prevPosts) =>
        prevPosts.map((post) => {
          if (post.id === postId) {
            return { ...post, comments: post.comments + 1 };
          }
          return post;
        })
      );

      // FIX: Update the comment with the new reply and ensure replyCount is accurate
      setCommentStates((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          replyContent: "",
          replyingTo: null,
          showReplyEmojiPicker: null,
          comments: prev[postId]?.comments.map((comment) => {
            if (comment._id === commentId) {
              const updatedReplies = [...(comment.replies || []), response.data];
              return {
                ...comment,
                replies: updatedReplies,
                replyCount: updatedReplies.length, // Ensure replyCount matches actual replies
              };
            }
            return comment;
          }),
          isSubmitting: false,
        },
      }));

      toast.success("Reply added successfully!");
    }
  } catch (error: unknown) {
    console.error("Error adding reply:", error);
    if (error && typeof error === 'object' && 'response' in error) {
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || "Failed to add reply");
    } else {
      toast.error("Failed to add reply");
    }
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        isSubmitting: false,
      },
    }));
  }
};

  // For getting replies
  const fetchReplies = async (postId: string, commentId: string) => {
    try {
      const response = await axiosClient.get(
        `/api/comments/posts/${postId}/comments/${commentId}/replies`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        }
      );

      setCommentStates((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          comments: prev[postId]?.comments.map((comment) => {
            if (comment._id === commentId) {
              return {
                ...comment,
                replies: response.data,
                replyCount: response.data.length,
              };
            }
            return comment;
          }),
          expandedReplies: {
            ...prev[postId]?.expandedReplies,
            [commentId]: true,
          },
        },
      }));
    } catch (error) {
      console.error("Error fetching replies:", error);
      toast.error("Failed to load replies");
    }
  };

 const fetchComments = async (postId: string) => {
  try {
    const response = await axiosClient.get(
      `/api/comments/posts/${postId}/comments`,
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...(prev[postId] || {
          content: "",
          showInput: false,
          isSubmitting: false,
          showCommentEmojiPicker: false,
          replyingTo: null,
          replyContent: "",
          showReplyEmojiPicker: null,
          expandedReplies: {},
        }),
        comments: response.data.map((comment: Comment) => ({
          ...comment,
          replies: comment.replies || [],
          // FIX: Ensure replyCount is properly set
          replyCount: comment.replies ? comment.replies.length : (comment.replyCount || 0),
        })),
      },
    }));

    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
  } catch (error) {
    console.error("Error fetching comments:", error);
    toast.error("Failed to load comments");
  }
};

  const toggleComments = (postId: string) => {
    if (!expandedComments[postId]) {
      fetchComments(postId);
    } else {
      setExpandedComments((prev) => ({ ...prev, [postId]: false }));
      setCommentStates((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          showCommentEmojiPicker: false,
          showReplyEmojiPicker: null,
        },
      }));
    }
  };

  const toggleReplies = (postId: string, commentId: string) => {
    const currentState = commentStates[postId]?.expandedReplies[commentId];
    if (!currentState) {
      fetchReplies(postId, commentId);
    } else {
      setCommentStates((prev) => ({
        ...prev,
        [postId]: {
          ...prev[postId],
          expandedReplies: {
            ...prev[postId]?.expandedReplies,
            [commentId]: false,
          },
        },
      }));
    }
  };

  const toggleCommentEmojiPicker = (postId: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        showCommentEmojiPicker: !prev[postId]?.showCommentEmojiPicker,
        showReplyEmojiPicker: null,
      },
    }));
  };

  const toggleReplyEmojiPicker = (postId: string, commentId: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        showReplyEmojiPicker: prev[postId]?.showReplyEmojiPicker === commentId ? null : commentId,
        showCommentEmojiPicker: false,
      },
    }));
  };

  const handleCommentEmojiSelect = (emoji: Emoji, postId: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        content: (prev[postId]?.content || "") + emoji.native,
        showCommentEmojiPicker: false,
      },
    }));
  };

  const handleReplyEmojiSelect = (emoji: Emoji, postId: string, ) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        replyContent: (prev[postId]?.replyContent || "") + emoji.native,
        showReplyEmojiPicker: null,
      },
    }));
  };

  const startReply = (postId: string, commentId: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        replyingTo: commentId,
        replyContent: "",
        showReplyEmojiPicker: null,
        showCommentEmojiPicker: false,
      },
    }));
  };

  const cancelReply = (postId: string) => {
    setCommentStates((prev) => ({
      ...prev,
      [postId]: {
        ...prev[postId],
        replyingTo: null,
        replyContent: "",
        showReplyEmojiPicker: null,
      },
    }));
  };

  const formatTime = (date: string | Date) => {
    return new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await axiosClient.get("/api/users/profile", {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        });
        const data = res.data || {};
        const genderAvatar = getAvatarByGender(data.gender);
        dispatch(setProfilePicture(data.profilePicture || genderAvatar));
        dispatch(setFullName(data.fullname || "Current User"));
        dispatch(setUsername(data.username || "@currentUser"));
        dispatch(setGender(data.gender || ""));
      } catch (err: unknown) {
        const error = err as {
          message?: string;
          response?: { status?: number; data?: unknown };
        };
        console.error("Fetch Profile error: ", {
          message: error.message,
          status: error.response?.status,
          data: error.response?.data,
        });
        toast.error("Failed to load profile data");
      }
    };
    fetchProfile();
  }, [dispatch]);

useEffect(() => {
  const fetchPosts = async () => {
    try {
      const res = await axiosClient.get("/api/posts/getPosts", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      console.log("=== FETCHED POSTS DEBUG ===");
      console.log("Raw response data:", res.data);
      
      // Count and log null posts
      const nullPostCount = res.data.filter((post: unknown) => post === null || post === undefined).length;
      if (nullPostCount > 0) {
        console.warn(`⚠️ Found ${nullPostCount} null/undefined posts in response`);
      }

      // Store original data for sorting and filter out null/undefined posts
      const originalPosts = res.data.filter((post: unknown) => post !== null && post !== undefined);

      const formattedPosts: Post[] = originalPosts.map((post: unknown) => {
        try {
          // Additional null check
          if (!post || typeof post !== 'object') {
            throw new Error('Invalid post object');
          }

          const postData = post as {
            _id: string;
            content: string;
            image?: string;
            likes: number;
            comments: unknown;
            shares: number;
            createdAt: string;
            user?: {
              profilePicture?: string;
              username?: string;
              fullname?: string;
              _id: string;
            };
            userReaction?: string;
            reactionCounts?: { [key: string]: number };
          };
          
          console.log("Post from backend:", postData);

        let totalCommentCount = 0;
        
        // Handle null, undefined, or missing comments
        if (postData.comments === null || postData.comments === undefined) {
          totalCommentCount = 0;
        } else if (typeof postData.comments === "number") {
          totalCommentCount = postData.comments;
        } else if (Array.isArray(postData.comments)) {
          totalCommentCount = postData.comments.reduce((total: number, comment: unknown) => {
            const commentData = comment as { replies?: unknown[] };
            let count = 1;
            
            if (commentData.replies && Array.isArray(commentData.replies)) {
              count += commentData.replies.length;
            }
            
            return total + count;
          }, 0);
        }

        const formattedPost: Post = {
          id: postData._id,
          caption: postData.content,
          media: postData.image
            ? {
                type: postData.image.includes("/video/")
                  ? "video" as const
                  : "image" as const,
                url: postData.image,
                name: postData.image.split("/").pop(),
              }
            : null,
          likes: postData.likes || 0,
          comments: totalCommentCount,
          shares: postData.shares || 0,
          time: formatTime(postData.createdAt),
          profilePicture: postData.user?.profilePicture || DefaultAvatar,
          username: postData.user?.username
            ? `@${postData.user.username}`
            : "@UnknownUser",
          name: postData.user?.fullname || "Unknown User",
          userId: postData.user?._id || "",
          userReaction: postData.userReaction || null,
          reactionCounts: postData.reactionCounts || {},
        };

        console.log("Formatted post comment count:", formattedPost.comments);
        console.log("Total comments including replies:", totalCommentCount);
        return formattedPost;
        } catch (error) {
          console.error("Error formatting post:", error, "Post data:", post);
          // Return null for invalid posts so they can be filtered out
          return null;
        }
      }).filter((post: Post | null): post is Post => post !== null); // Filter out any null/invalid posts

      console.log("All formatted posts:", formattedPosts);
      
      /**
       * Post Sorting Algorithm
       * 
       * Sorts posts by createdAt timestamp in descending order (newest first).
       * This ensures:
       * 1. Consistent post ordering across page refreshes
       * 2. Deterministic behavior regardless of browser or session
       * 3. New posts appear at the top of the feed
       * 
       * The sorting is based on the original backend timestamp, not the formatted time string,
       * ensuring accuracy and consistency across different time zones and locales.
       */
      const sortedPosts = formattedPosts.sort((a, b) => {
        // Get the original post data to access the createdAt timestamp
        const originalPostA = originalPosts.find((post: { _id: string }) => post._id === a.id);
        const originalPostB = originalPosts.find((post: { _id: string }) => post._id === b.id);
        
        const dateA = new Date(originalPostA?.createdAt || 0);
        const dateB = new Date(originalPostB?.createdAt || 0);
        
        return dateB.getTime() - dateA.getTime(); // Newest first
      });
      
      setPosts(sortedPosts);
    } catch (err: unknown) {
      const error = err as {
        message?: string;
        response?: { status?: number; data?: { message?: string } };
      };
      console.error("Fetch Posts error: ", {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
      });
      toast.error(error.response?.data?.message || "Failed to load posts");
    }
  };

  fetchPosts();
}, [currentUserId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target as Node)
      ) {
        setShowEmojiPicker(false);
      }

      if (
        commentEmojiPickerRef.current &&
        !commentEmojiPickerRef.current.contains(event.target as Node)
      ) {
        Object.keys(commentStates).forEach((postId) => {
          setCommentStates((prev) => ({
            ...prev,
            [postId]: {
              ...prev[postId],
              showCommentEmojiPicker: false,
            },
          }));
        });
      }

      if (
        replyEmojiPickerRef.current &&
        !replyEmojiPickerRef.current.contains(event.target as Node)
      ) {
        Object.keys(commentStates).forEach((postId) => {
          setCommentStates((prev) => ({
            ...prev,
            [postId]: {
              ...prev[postId],
              showReplyEmojiPicker: null,
            },
          }));
        });
      }

      if (
        optionsMenuRef.current &&
        !optionsMenuRef.current.contains(event.target as Node)
      ) {
        setShowOptionsMenu(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [commentStates]);

  const handleEmojiSelect = (emoji: Emoji) => {
    if (textareaRef.current) {
      const cursorPos = textareaRef.current.selectionStart;
      const text = textareaRef.current.value;
      const newText =
        text.slice(0, cursorPos) + emoji.native + text.slice(cursorPos);
      textareaRef.current.value = newText;
      textareaRef.current.selectionEnd = cursorPos + emoji.native.length;
      textareaRef.current.focus();
    }
  };

  const handleFileSelect = (
    event: React.ChangeEvent<HTMLInputElement>,
    type: "image" | "video"
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        toast.error("File size must be less than 50MB");
        return;
      }

      setSelectedMedia(file);
      setSelectedMediaType(type);

      if (type === "image") {
        toast.success(`Selected image: ${file.name}`);
      } else {
        toast.success(`Selected video: ${file.name}`);
      }
    }
  };

  const handlePostSubmit = async () => {
    if (textareaRef.current && textareaRef.current.value.trim()) {
      setIsPosting(true);
      const formData = new FormData();
      formData.append("content", textareaRef.current.value.trim());

      if (selectedMedia) {
        formData.append("media", selectedMedia);
      }

      try {
        const response = await axiosClient.post(
          "/api/posts/createPost",
          formData,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
              "Content-Type": "multipart/form-data",
            },
          }
        );

        if (response.data.success) {
          const newPostData = response.data.data;
          const newPost: Post = {
            id: newPostData._id,
            caption: newPostData.content,
            media: newPostData.image
              ? {
                  type: newPostData.image.includes("/video/")
                    ? ("video" as const)
                    : ("image" as const),
                  url: newPostData.image,
                  name: newPostData.image.split("/").pop(),
                }
              : null,
            likes: newPostData.likes?.length || 0,
            comments: newPostData.comments?.length || 0,
            shares: newPostData.shares || 0,
            time: formatTime(newPostData.createdAt),
            profilePicture:
              newPostData.user?.profilePicture || getAvatarByGender(gender),
            username: newPostData.user?.username
              ? `@${newPostData.user.username}`
              : "@CurrentUser",
            name: newPostData.user?.fullname || fullname || "Current User",
            userId: newPostData.user?._id || currentUserId || "",
            userReaction: null,
            reactionCounts: {},
          };

          setPosts((prevPosts) => [newPost, ...prevPosts]);
          textareaRef.current.value = "";
          setSelectedMedia(null);
          setSelectedMediaType(null);
          setShowPostOptions(false);
          setShowEmojiPicker(false);
          if (imageInputRef.current) imageInputRef.current.value = "";
          if (videoInputRef.current) videoInputRef.current.value = "";
          
          // Trigger hashtag refresh for new posts too
          setHashtagRefreshKey(prev => prev + 1);
          
          toast.success("Post created successfully!");
        } else {
          toast.error(response.data.message || "Failed to create post");
        }
      } catch (err: unknown) {
        const error = err as {
          message?: string;
          response?: {
            status?: number;
            data?: {
              message?: string;
              error?: string;
              stack?: string;
            };
          };
        };

        const errorMessage =
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Failed to create post. Please check your connection and try again.";

        toast.error(errorMessage);
      } finally {
        setIsPosting(false);
      }
    } else {
      toast.error("Please enter a caption!");
    }
  };

  const toggleEmojiPicker = () => {
    if (!showEmojiPicker && emojiButtonRef.current) {
      const buttonRect = emojiButtonRef.current.getBoundingClientRect();
      setEmojiPickerPosition({
        top: buttonRect.bottom + 8, // 8px below the button
        left: buttonRect.left
      });
    }
    setShowEmojiPicker(!showEmojiPicker);
    if (!showEmojiPicker && textareaRef.current)
      setTimeout(() => textareaRef.current?.focus(), 0);
  };

  const handleEditPost = (post: Post) => {
    setEditingPost(post.id);
    setEditContent(post.caption);
    setShowOptionsMenu(null);
  };

  const handleSaveEdit = async () => {
    if (!editingPost || !editContent.trim()) {
      toast.error("Please enter content for the post");
      return;
    }

    try {
      const response = await editPost(editingPost, editContent.trim(), editMedia || undefined);
      
      if (response.success) {
        // Update the post in the posts array
        setPosts(prevPosts => 
          prevPosts.map(post => 
            post.id === editingPost 
              ? {
                  ...post,
                  caption: response.post.content,
                  media: response.post.image ? {
                    type: response.post.image.includes("/video/") ? "video" : "image",
                    url: response.post.image,
                    name: response.post.image.split("/").pop() || ""
                  } : null
                }
              : post
          )
        );
        
        // Reset edit state
        setEditingPost(null);
        setEditContent("");
        setEditMedia(null);
        
        // Trigger hashtag refresh
        setHashtagRefreshKey(prev => prev + 1);
        
        toast.success("Post updated successfully!");
      }
    } catch (error) {
      console.error("Error editing post:", error);
      toast.error("Failed to update post");
    }
  };

  const handleCancelEdit = () => {
    setEditingPost(null);
    setEditContent("");
    setEditMedia(null);
  };

const handleReaction = async (
  postId: string,
  reactionType: string = "like"
) => {
  try {
    const response = await axiosClient.post(
      `/api/likes/toggle/Post/${postId}`,
      { reactionType },
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      }
    );

    // Define isRemovingReaction here so it's accessible throughout the function
    let isRemovingReaction = false;

    setPosts((prevPosts) =>
      prevPosts.map((post) => {
        if (post.id === postId) {
          const currentReaction = post.userReaction;
          const isSameReaction = currentReaction === reactionType;
          isRemovingReaction = isSameReaction && !response.data.liked;
          const isChangingReaction = currentReaction && currentReaction !== reactionType;

          const updatedPost = { ...post };

          if (isRemovingReaction) {
            // Removing reaction
            updatedPost.userReaction = null;
            updatedPost.likes = Math.max(0, post.likes - 1);
            if (post.reactionCounts?.[reactionType]) {
              updatedPost.reactionCounts = {
                ...post.reactionCounts,
                [reactionType]: Math.max(0, (post.reactionCounts[reactionType] || 0) - 1)
              };
            }
          } else if (isChangingReaction) {
            // Changing reaction type
            const oldReactionType = currentReaction!;
            updatedPost.userReaction = reactionType;
            
            // Decrease old reaction count
            if (post.reactionCounts?.[oldReactionType]) {
              updatedPost.reactionCounts = {
                ...post.reactionCounts,
                [oldReactionType]: Math.max(0, (post.reactionCounts[oldReactionType] || 0) - 1)
              };
            }
            
            // Increase new reaction count
            updatedPost.reactionCounts = {
              ...updatedPost.reactionCounts!,
              [reactionType]: (updatedPost.reactionCounts?.[reactionType] || 0) + 1
            };
          } else if (response.data.liked) {
            // Adding new reaction
            updatedPost.userReaction = reactionType;
            updatedPost.likes = post.likes + 1;
            updatedPost.reactionCounts = {
              ...post.reactionCounts,
              [reactionType]: (post.reactionCounts?.[reactionType] || 0) + 1
            };
          }

          return updatedPost;
        }
        return post;
      })
    );

    // Fix: Check if the reaction was successful before showing success message
    if (response.data && response.data.message) {
      if (response.data.message.includes("successfully") || response.data.liked !== undefined) {
        toast.success(response.data.message || "Reaction added successfully!");
      }
    }

    // Now isRemovingReaction is accessible here
    if (response.data.liked && !isRemovingReaction) {
      const likedPost = posts.find((post) => post.id === postId);
      if (likedPost && likedPost.userId !== currentUserId) {
        const userState = {
          user: {
            username: fullname || 'User',
            profilePicture: profilePicture || '',
            _id: currentUserId
          }
        };
        localStorage.setItem('userState', JSON.stringify(userState));
        
        // FIX: Use the correct notification function with proper message
        socketService.sendLikeNotification({
          recipientId: likedPost.userId,
          senderId: currentUserId,
          targetType: "Post",
          targetId: postId,
          type: "like",
          reactionType: reactionType,
          message: `${fullname || 'Someone'} ${getReactionVerb(reactionType)} your post` // Add proper message
        });
      }
    }
  } catch (err: unknown) {
    const error = err as {
      message?: string;
      response?: { data?: { message?: string } };
    };
    console.error("Reaction error:", error);
    if (error.response?.data?.message && !error.response.data.message.includes("successfully")) {
      toast.error(error.response.data.message);
    } else {
      toast.error("Failed to add reaction");
    }
  }
  setShowReactionOptions((prev) => ({ ...prev, [postId]: false }));
};

// Add helper function for reaction verbs
const getReactionVerb = (reactionType: string): string => {
  const reactionVerbs: { [key: string]: string } = {
    like: "liked",
    love: "loved", 
    haha: "laughed at",
    wow: "was amazed by",
    sad: "felt sad about",
    angry: "got angry at"
  };
  return reactionVerbs[reactionType] || "reacted to";
};

  const toggleOptionsMenu = (postId: string) => {
    setShowOptionsMenu(showOptionsMenu === postId ? null : postId);
  };

  const handleSavePost = async (postId: string) => {
    try {
      console.log(`${postId} has been saved!`);
      toast.success("Post saved!");
      setShowOptionsMenu(null);
    } catch (error) {
      console.error("Error saving post:", error);
      toast.error("Failed to save post");
    }
  };

  const handleHidePost = (postId: string) => {
    setPosts(posts.filter((post) => post.id !== postId));
    toast.success("Post hidden");
    setShowOptionsMenu(null);
  };

  const handleReportPost = async (postId: string) => {
    try {
      console.log(`${postId} has been reported`);
      toast.success("Post reported. Our team will review it shortly.");
      setShowOptionsMenu(null);
    } catch (error) {
      console.error("Error reporting post:", error);
      toast.error("Failed to report post");
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      setIsDeleting(postId);
      await axiosClient.delete(`/api/posts/${postId}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
        },
      });

      setPosts(posts.filter((post) => post.id !== postId));
      toast.success("Post deleted successfully");
      setShowOptionsMenu(null);
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error("Error deleting post:", error);
      toast.error("Failed to delete post");
    } finally {
      setIsDeleting(null);
    }
  };

  const clearSelectedMedia = () => {
    setSelectedMedia(null);
    setSelectedMediaType(null);
    if (imageInputRef.current) imageInputRef.current.value = "";
    if (videoInputRef.current) videoInputRef.current.value = "";
    toast.info("Media cleared");
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    try {
      const response = await axiosClient.delete(
        `/api/comments/posts/${postId}/comments/${commentId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        }
      );

      if (response.data.success) {
        // Remove the comment from the frontend state
        setCommentStates((prev) => ({
          ...prev,
          [postId]: {
            ...prev[postId],
            comments: prev[postId]?.comments.filter(
              (comment) => comment._id !== commentId
            ),
          },
        }));

        // Update the post's comment count
        setPosts((prevPosts) =>
          prevPosts.map((post) => {
            if (post.id === postId) {
              return {
                ...post,
                comments: Math.max(0, post.comments - 1),
              };
            }
            return post;
          })
        );

        toast.success("Comment deleted successfully!");
      }
    } catch (error) {
      console.error("Error deleting comment:", error);
      toast.error( "Failed to delete comment");
    }
  };

  const handleDeleteReply = async (postId: string, commentId: string, replyId: string) => {
    try {
      const response = await axiosClient.delete(
        `/api/comments/posts/${postId}/comments/${commentId}/replies/${replyId}`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
          },
        }
      );

      if (response.data.success) {
        // Remove the reply from the frontend state
        setCommentStates((prev) => ({
          ...prev,
          [postId]: {
            ...prev[postId],
            comments: prev[postId]?.comments.map((comment) => {
              if (comment._id === commentId) {
                const updatedReplies = comment.replies?.filter((reply) => reply._id !== replyId) || [];
                return {
                  ...comment,
                  replies: updatedReplies,
                  replyCount: Math.max(0, (comment.replyCount || 0) - 1),
                };
              }
              return comment;
            }),
          },
        }));

        toast.success("Reply deleted successfully!");
      }
    } catch (error) {
      console.error("Error deleting reply:", error);
      toast.error( "Failed to delete reply");
    }
  };

  return (
    <motion.div 
      className="flex h-screen"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      <div className="flex-1 w-[950px] relative flex flex-col min-h-screen">
        <motion.div 
          className="flex h-[calc(100vh-80px)] overflow-y-auto scrollbar-hide items-start justify-between w-full px-8 py-6 ml-[6rem] mt-[5rem]"
          variants={containerVariants}
        >
          <div className="flex-1 max-w-3xl">
            {/* Create Post */}
            <div 
              className="bg-white flex flex-col shadow-md rounded-2xl p-4 mt-6 mb-4 relative"
              style={{ zIndex: 1000 }}
            >
              <div className="flex items-center gap-4 mt-2">
                <img
                  src={profilePicture || getAvatarByGender(gender)}
                  alt="Profile"
                  className="w-12 h-12 rounded-full object-cover"
                  onError={(e) =>
                    (e.currentTarget.src = getAvatarByGender(gender))
                  }
                />
                <textarea
                  ref={textareaRef}
                  className="w-full border font-['Nunito Bold'] text-black rounded-xl p-3 outline-none resize-none"
                  rows={2}
                  placeholder="What's on your Heart? #Hashtag... @Mention... Link..."
                  onFocus={() => setShowPostOptions(true)}
                ></textarea>
              </div>

              {selectedMedia && (
                <div className="mt-3 p-2 bg-gray-100 rounded-lg flex items-center justify-between">
                    <span className="text-sm text-gray-700">
                      Selected: {selectedMedia.name} ({selectedMediaType})
                    </span>
                    <button
                      onClick={clearSelectedMedia}
                      className="text-red-500 hover:text-red-700 text-sm"
                    >
                      Remove
                    </button>
                </div>
              )}

              {showPostOptions && (
                <div 
                  className="flex items-center justify-between mt-4 p-2"
                  style={{ zIndex: 1001 }}
                >
                    <div className="flex gap-4 text-[#611DD0]">
                      <input
                        type="file"
                        ref={imageInputRef}
                        onChange={(e) => handleFileSelect(e, "image")}
                        accept="image/*"
                        className="hidden"
                      />
                      <button
                        className="p-2 cursor-pointer hover:bg-purple-100 rounded-full transition-colors"
                        onClick={() => imageInputRef.current?.click()}
                        title="Upload image"
                      >
                        <span className="text-2xl">📸</span>
                      </button>

                      <input
                        type="file"
                        ref={videoInputRef}
                        onChange={(e) => handleFileSelect(e, "video")}
                        accept="video/*"
                        className="hidden"
                      />
                      <button
                        className="p-2 cursor-pointer hover:bg-purple-100 rounded-full transition-colors"
                        onClick={() => videoInputRef.current?.click()}
                        title="Upload video"
                      >
                        <FaVideo className="text-xl text-[#611DD0]" />
                      </button>

                      <button
                        ref={emojiButtonRef}
                        className="p-2 cursor-pointer hover:bg-purple-100 rounded-full transition-colors"
                        onClick={toggleEmojiPicker}
                        title="Add emoji"
                        style={{ zIndex: 1002 }}
                      >
                        <span className="text-2xl">😊</span>
                      </button>
                    </div>
                    <button
                      className="flex items-center gap-2 bg-[#611DD0] text-white px-4 py-2 rounded-lg hover:bg-[#a679ee] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      onClick={handlePostSubmit}
                      disabled={isPosting}
                    >
                      {isPosting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Posting...
                        </>
                      ) : (
                        "Post"
                      )}
                    </button>
                </div>
              )}
              
              {showEmojiPicker && (
                <div
                  ref={emojiPickerRef}
                  style={{ 
                    position: 'fixed',
                    zIndex: 100000,
                    top: `${emojiPickerPosition.top}px`,
                    left: `${emojiPickerPosition.left}px`
                  }}
                >
                  <Picker
                    data={data}
                    onEmojiSelect={handleEmojiSelect}
                    theme="light"
                    previewPosition="none"
                    skinTonePosition="none"
                  />
                </div>
              )}
            </div>

            {/* Stories Slider */}
            <div style={{ zIndex: 50 }}>
              <Story />
            </div>

            {/* Post Feeds */}
            <motion.div 
              className="flex flex-col gap-6"
              variants={containerVariants}
            >
              {posts.map((post, index) => (
                <motion.div
                  key={post.id}
                  className={`bg-white shadow-md mt-3 rounded-2xl p-6 relative ${showOptionsMenu === post.id ? 'z-[100]' : 'z-0'}`}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  whileHover={{ y: -2 }}
                  transition={{ duration: 0.2, delay: index * 0.1 }}
                  layout
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <motion.img
                        src={post.profilePicture}
                        alt={post.name}
                        className="w-12 h-12 rounded-full object-cover"
                        onError={(e) => (e.currentTarget.src = DefaultAvatar)}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.95 }}
                      />
                      <div>
                        <h3 className="font-semibold text-gray-800">
                          {post.name}{" "}
                          <span className="text-gray-600 font-normal">
                            {post.username}
                          </span>
                        </h3>
                        <p className="text-sm text-gray-500">{post.time}</p>
                      </div>
                    </div>
                    <div className="relative">
                      <motion.button
                        className="text-gray-700 p-2 rounded-full hover:bg-gray-100"
                        onClick={() => toggleOptionsMenu(post.id)}
                        whileHover={{ scale: 1.1, rotate: 90 }}
                        whileTap={{ scale: 0.9 }}
                      >
                        <FaEllipsisV />
                      </motion.button>

                      <AnimatePresence>
                        {showOptionsMenu === post.id && (
                          <motion.div
                            ref={optionsMenuRef}
                            className="absolute right-0 top-4 bg-white shadow-lg rounded-lg p-2 w-48 z-[200] border border-gray-200"
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            transition={{ type: "spring", stiffness: 300, damping: 20 }}
                          >
                            <motion.button
                              className="w-full text-left p-2 hover:bg-gray-100 rounded-md text-gray-700"
                              onClick={() => handleSavePost(post.id)}
                              whileHover={{ x: 5 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              Save Post
                            </motion.button>
                            <motion.button
                              className="w-full text-left p-2 hover:bg-gray-100 rounded-md text-gray-700"
                              onClick={() => handleHidePost(post.id)}
                              whileHover={{ x: 5 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              Hide this post
                            </motion.button>
                            <motion.button
                              className="w-full text-left p-2 hover:bg-gray-100 rounded-md text-gray-700"
                              onClick={() => handleReportPost(post.id)}
                              whileHover={{ x: 5 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              Report post
                            </motion.button>

                            {post.userId === currentUserId && (
                              <>
                                <button
                                  className="w-full text-left p-2 hover:bg-blue-50 rounded-md text-blue-600 border-t border-gray-200 mt-2"
                                  onClick={() => handleEditPost(post)}
                                >
                                  Edit post
                                </button>
                                <button
                                  className="w-full text-left p-2 hover:bg-red-50 rounded-md text-red-600"
                                  onClick={() => setShowDeleteConfirm(post.id)}
                                >
                                  Delete post
                                </button>
                              </>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                  <div className="mt-4">
                    {editingPost === post.id ? (
                      <div className="space-y-3">
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full border rounded-xl p-3 outline-none resize-none font-['Nunito Bold'] text-black"
                          rows={3}
                          placeholder="What's on your Heart? #Hashtag... @Mention... Link..."
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="file"
                            style={{background: "#fff"}}
                            accept="image/*,video/*"
                            onChange={(e) => setEditMedia(e.target.files?.[0] || null)}
                            className="text-sm"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={handleSaveEdit}
                            className="px-4 py-2 bg-[#611DD0] text-white rounded-lg hover:bg-[#a679ee] transition-colors"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-gray-800 text-lg text-left break-words mb-2">
                          {post.caption.replace(/#\w+/g, "")}
                        </p>
                        {post.caption.match(/#\w+/g) && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {post.caption.match(/#\w+/g)?.map((hashtag, index) => (
                              <span
                                key={index}
                                className="text-[#611DD0] font-medium"
                              >
                                {hashtag}
                              </span>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  {post.media && (
                    <motion.div 
                      className="mt-4"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      {post.media.type === "image" && (
                        <img
                          src={post.media.url}
                          alt="post media"
                          className="rounded-xl max-h-[600px] w-full object-contain bg-gray-50"
                          onError={(e) => {
                            console.error(
                              "Failed to load post image:",
                              post.media?.url
                            );
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      )}
                      {post.media.type === "video" && (
                        <video
                          autoPlay
                          playsInline
                          controls
                          className="rounded-xl max-h-[600px] w-full object-contain bg-gray-50"
                        >
                          <source src={post.media.url} />
                          Your browser does not support the video tag.
                        </video>
                      )}
                    </motion.div>
                  )}
                  <div className="flex justify-between text-gray-800 mt-6 text-sm">
                    {/* Only show counts if current user is the post owner */}
                    {post.userId === currentUserId ? (
                      <>
                        <motion.span
                          className="flex ml-10 items-center gap-2 cursor-pointer relative"
                          onMouseEnter={() =>
                            setShowReactionOptions((prev) => ({
                              ...prev,
                              [post.id]: true,
                            }))
                          }
                          onMouseLeave={() =>
                            setShowReactionOptions((prev) => ({
                              ...prev,
                              [post.id]: false,
                            }))
                          }
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          {post.userReaction ? (
                            <motion.span 
                              className="text-xl"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            >
                              {getReactionIcon(post.userReaction)}
                            </motion.span>
                          ) : (
                            <BiSolidLike size={20} />
                          )}
                          {post.likes}
                          <AnimatePresence>
                            {showReactionOptions[post.id] && (
                              <motion.div 
                                className="absolute bottom-4 h-10 left-0 bg-white shadow-lg rounded-lg p-2 flex gap-2 z-10"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                transition={{ type: "spring", stiffness: 300 }}
                              >
                                {["like", "love", "haha", "wow", "sad"].map((reaction) => (
                                  <motion.span
                                    key={reaction}
                                    onClick={() => handleReaction(post.id, reaction)}
                                    className="cursor-pointer text-xl"
                                    whileHover={{ scale: 1.5, y: -5 }}
                                    whileTap={{ scale: 1.2 }}
                                    transition={{ type: "spring", stiffness: 400 }}
                                  >
                                    {getReactionIcon(reaction)}
                                  </motion.span>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.span>

                        <motion.span
                          className="flex items-center gap-2 cursor-pointer"
                          onClick={() => toggleComments(post.id)}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <FaRegCommentDots size={20} />
                          {post.comments}
                        </motion.span>

                        <motion.span 
                          className="flex mr-10 items-center gap-2"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <FaShare size={20} />
                          {post.shares}
                        </motion.span>
                      </>
                    ) : (
                      <>
                        {/* Show only icons without counts for non-owners */}
                        <motion.span
                          className="flex ml-10 items-center gap-2 cursor-pointer relative"
                          onMouseEnter={() =>
                            setShowReactionOptions((prev) => ({
                              ...prev,
                              [post.id]: true,
                            }))
                          }
                          onMouseLeave={() =>
                            setShowReactionOptions((prev) => ({
                              ...prev,
                              [post.id]: false,
                            }))
                          }
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          {post.userReaction ? (
                            <motion.span 
                              className="text-xl"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            >
                              {getReactionIcon(post.userReaction)}
                            </motion.span>
                          ) : (
                            <BiSolidLike size={20} />
                          )}
                          <AnimatePresence>
                            {showReactionOptions[post.id] && (
                              <motion.div 
                                className="absolute bottom-4 h-10 left-0 bg-white shadow-lg rounded-lg p-2 flex gap-2 z-10"
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                transition={{ type: "spring", stiffness: 300 }}
                              >
                                {["like", "love", "haha", "wow", "sad"].map((reaction) => (
                                  <motion.span
                                    key={reaction}
                                    onClick={() => handleReaction(post.id, reaction)}
                                    className="cursor-pointer text-xl"
                                    whileHover={{ scale: 1.5, y: -5 }}
                                    whileTap={{ scale: 1.2 }}
                                    transition={{ type: "spring", stiffness: 400 }}
                                  >
                                    {getReactionIcon(reaction)}
                                  </motion.span>
                                ))}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.span>

                        <motion.span
                          className="flex items-center gap-2 cursor-pointer"
                          onClick={() => toggleComments(post.id)}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <FaRegCommentDots size={20} />
                        </motion.span>

                        <motion.span 
                          className="flex mr-10 items-center gap-2"
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          <FaShare size={20} />
                        </motion.span>
                      </>
                    )}
                  </div>
                  
                  {/* Comments Section */}
                  <AnimatePresence>
                    {expandedComments[post.id] && (
                      <motion.div 
                        className="mt-4 border-t pt-4"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3 }}
                      >
                        {/* Comment input */}
                        <div className="flex items-center gap-3 mb-4">
                          <motion.img
                            src={profilePicture || getAvatarByGender(gender)}
                            alt="Profile"
                            className="w-8 h-8 rounded-full object-cover"
                            onError={(e) =>
                              (e.currentTarget.src = getAvatarByGender(gender))
                            }
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                          />
                          <div className="flex-1 relative">
                            <motion.input
                              style={{ background: "#fff" }}
                              type="text"
                              placeholder="Add your thoughts..."
                              value={commentStates[post.id]?.content || ""}
                              onChange={(e) =>
                                handleCommentChange(post.id, e.target.value)
                              }
                              className="w-full border border-gray-300 text-black rounded-full px-4 py-2 pr-16 focus:outline-none focus:border-[#611DD0]"
                              onKeyPress={(e) => {
                                if (
                                  e.key === "Enter" &&
                                  commentStates[post.id]?.content.trim()
                                ) {
                                  handleSubmitComment(post.id);
                                }
                              }}
                              whileFocus={{ scale: 1.02 }}
                              transition={{ type: "spring", stiffness: 300 }}
                            />
                            <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                              <motion.button
                                onClick={() => toggleCommentEmojiPicker(post.id)}
                                className="text-gray-500 hover:text-[#611DD0] transition-colors"
                                whileHover={{ scale: 1.2 }}
                                whileTap={{ scale: 0.9 }}
                              >
                                <FaSmile size={18} />
                              </motion.button>
                              <motion.button
                                onClick={() => handleSubmitComment(post.id)}
                                disabled={
                                  !commentStates[post.id]?.content.trim() ||
                                  commentStates[post.id]?.isSubmitting
                                }
                                className="text-[#611DD0] disabled:text-gray-400 transition-colors"
                                whileHover={{ scale: 1.2 }}
                                whileTap={{ scale: 0.9 }}
                              >
                                {commentStates[post.id]?.isSubmitting ? (
                                  <motion.div 
                                    className="w-4 h-4 border-2 border-[#611DD0] border-t-transparent rounded-full"
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                  ></motion.div>
                                ) : (
                                  <FaPaperPlane size={16} />
                                )}
                              </motion.button>
                            </div>

                            {/* Comment emoji picker */}
                            <AnimatePresence>
                              {commentStates[post.id]?.showCommentEmojiPicker && (
                                <motion.div
                                  ref={commentEmojiPickerRef}
                                  className="absolute bottom-12 right-0 z-[9999]"
                                  initial={{ opacity: 0, scale: 0.8 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  exit={{ opacity: 0, scale: 0.8 }}
                                  transition={{ type: "spring", stiffness: 200, damping: 15 }}
                                >
                                  <Picker
                                    data={data}
                                    onEmojiSelect={(emoji: Emoji) =>
                                      handleCommentEmojiSelect(emoji, post.id)
                                    }
                                    theme="light"
                                    previewPosition="none"
                                    skinTonePosition="none"
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>

                        {/* Comments list */}
                        <motion.div 
                          className="space-y-4 max-h-96 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent"
                          layout
                        >
                          {commentStates[post.id]?.comments?.map((comment, index) => (
                            <motion.div 
                              key={comment._id} 
                              className="comment-container"
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                            >
                              <div className="flex items-start gap-3">
                                <motion.img
                                  src={comment.user.profilePicture || DefaultAvatar}
                                  alt={comment.user.username}
                                  className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                  onError={(e) =>
                                    (e.currentTarget.src = DefaultAvatar)
                                  }
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.95 }}
                                />
                                <motion.div 
                                  className="flex-1 bg-gray-50 rounded-lg p-3"
                                  whileHover={{ scale: 1.01 }}
                                  transition={{ type: "spring", stiffness: 300 }}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <div className="flex items-center gap-2">
                                      <span className="font-semibold text-sm text-gray-800">
                                        {comment.user.username}
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {new Date(
                                          comment.createdAt
                                        ).toLocaleTimeString([], {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                    </div>
                                    {/* Delete button for comment owner */}
                                    {comment.user._id === currentUserId && (
                                      <motion.button
                                        onClick={() => handleDeleteComment(post.id, comment._id)}
                                        className="text-red-500 hover:text-red-700 text-xs p-1"
                                        whileHover={{ scale: 1.1 }}
                                        whileTap={{ scale: 0.9 }}
                                        title="Delete comment"
                                      >
                                        <FaTrash size={12} />
                                      </motion.button>
                                    )}
                                  </div>
                                  <p className="text-sm text-left text-gray-800 mb-2">
                                    {comment.content}
                                  </p>
                                  <div className="flex items-center gap-4 mt-2">
                                    <motion.button
                                      onClick={() =>
                                        handleCommentLike(post.id, comment._id)
                                      }
                                      className={`flex items-center gap-1 text-xs ${
                                        comment.likes.includes(currentUserId)
                                          ? "text-[#611DD0] font-medium"
                                          : "text-gray-500"
                                      } hover:text-[#611DD0] transition-colors`}
                                      whileHover={{ scale: 1.1 }}
                                      whileTap={{ scale: 0.9 }}
                                    >
                                      <BiSolidLike size={14} />
                                      <span>{comment.likes.length}</span>
                                    </motion.button>
                                    <motion.button
                                      onClick={() => startReply(post.id, comment._id)}
                                      className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#611DD0] transition-colors"
                                      whileHover={{ scale: 1.1 }}
                                      whileTap={{ scale: 0.9 }}
                                    >
                                      <FaReply size={12} />
                                      <span>Reply</span>
                                    </motion.button>
{((comment.replyCount && comment.replyCount > 0) || (comment.replies && comment.replies.length > 0)) && (
  <motion.button
    onClick={() => toggleReplies(post.id, comment._id)}
    className="flex items-center gap-1 text-xs text-[#611DD0] hover:underline"
    whileHover={{ scale: 1.05 }}
    whileTap={{ scale: 0.95 }}
  >
    {commentStates[post.id]?.expandedReplies[comment._id] ? (
      <>
        <FaCaretUp size={12} />
        <span>Hide {comment.replyCount || comment.replies?.length || 0} replies</span>
      </>
    ) : (
      <>
        <FaCaretDown size={12} />
        <span>View {comment.replyCount || comment.replies?.length || 0} replies</span>
      </>
    )}
  </motion.button>
)}
                                  </div>
                                </motion.div>
                              </div>

                              {/* Reply input */}
                              <AnimatePresence>
                                {commentStates[post.id]?.replyingTo === comment._id && (
                                  <motion.div 
                                    className="ml-11 mt-3 flex items-center gap-2"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                  >
                                    <motion.img
                                      src={profilePicture || getAvatarByGender(gender)}
                                      alt="Profile"
                                      className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                                      onError={(e) =>
                                        (e.currentTarget.src = getAvatarByGender(gender))
                                      }
                                      whileHover={{ scale: 1.1 }}
                                      whileTap={{ scale: 0.95 }}
                                    />
                                    <div className="flex-1 relative">
                                      <motion.input
                                        style={{ background: "#fff" }}
                                        type="text"
                                        placeholder="Write a reply..."
                                        value={commentStates[post.id]?.replyContent || ""}
                                        onChange={(e) =>
                                          handleReplyChange(post.id, comment._id, e.target.value)
                                        }
                                        className="w-full border border-gray-300 text-black rounded-full px-3 py-1 pr-16 focus:outline-none focus:border-[#611DD0] text-sm"
                                        onKeyPress={(e) => {
                                          if (
                                            e.key === "Enter" &&
                                            commentStates[post.id]?.replyContent.trim()
                                          ) {
                                            handleSubmitReply(post.id, comment._id);
                                          }
                                        }}
                                        whileFocus={{ scale: 1.02 }}
                                        transition={{ type: "spring", stiffness: 300 }}
                                      />
                                      <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex items-center gap-2">
                                        <motion.button
                                          onClick={() => toggleReplyEmojiPicker(post.id, comment._id)}
                                          className="text-gray-400 hover:text-[#611DD0] transition-colors"
                                          whileHover={{ scale: 1.2 }}
                                          whileTap={{ scale: 0.9 }}
                                        >
                                          <FaSmile size={14} />
                                        </motion.button>
                                        <motion.button
                                          onClick={() => handleSubmitReply(post.id, comment._id)}
                                          disabled={
                                            !commentStates[post.id]?.replyContent.trim() ||
                                            commentStates[post.id]?.isSubmitting
                                          }
                                          className="text-[#611DD0] disabled:text-gray-400 transition-colors"
                                          whileHover={{ scale: 1.2 }}
                                          whileTap={{ scale: 0.9 }}
                                        >
                                          <FaPaperPlane size={12} />
                                        </motion.button>
                                        <motion.button
                                          onClick={() => cancelReply(post.id)}
                                          className="text-gray-400 hover:text-red-500 transition-colors"
                                          whileHover={{ scale: 1.2 }}
                                          whileTap={{ scale: 0.9 }}
                                        >
                                          ×
                                        </motion.button>
                                      </div>

                                      {/* Reply emoji picker */}
                                      <AnimatePresence>
                                        {commentStates[post.id]?.showReplyEmojiPicker === comment._id && (
                                          <motion.div
                                            ref={replyEmojiPickerRef}
                                            className="absolute bottom-8 right-0 z-[9999]"
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.8 }}
                                            transition={{ type: "spring", stiffness: 200, damping: 15 }}
                                          >
                                            <Picker
                                              data={data}
                                              onEmojiSelect={(emoji: Emoji) =>
                                                handleReplyEmojiSelect(emoji, post.id)
                                              }
                                              theme="light"
                                              previewPosition="none"
                                              skinTonePosition="none"
                                            />
                                          </motion.div>
                                        )}
                                      </AnimatePresence>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>

                              {/* Replies list */}
                              <AnimatePresence>
                                {commentStates[post.id]?.expandedReplies[comment._id] && (
                                  <motion.div 
                                    className="ml-11 mt-3 space-y-3 border-l-2 border-gray-200 pl-3"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.3 }}
                                  >
                                    {comment.replies?.map((reply, replyIndex) => (
                                      <motion.div 
                                        key={reply._id} 
                                        className="flex items-start gap-2"
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: replyIndex * 0.05 }}
                                      >
                                        <motion.img
                                          src={reply.user.profilePicture || DefaultAvatar}
                                          alt={reply.user.username}
                                          className="w-6 h-6 rounded-full object-cover flex-shrink-0"
                                          onError={(e) =>
                                            (e.currentTarget.src = DefaultAvatar)
                                          }
                                          whileHover={{ scale: 1.1 }}
                                          whileTap={{ scale: 0.95 }}
                                        />
                                        <motion.div 
                                          className="flex-1 bg-gray-50 rounded-lg p-2"
                                          whileHover={{ scale: 1.01 }}
                                          transition={{ type: "spring", stiffness: 300 }}
                                        >
                                          <div className="flex items-center justify-between mb-1">
                                            <div className="flex items-center gap-2">
                                              <span className="font-semibold text-xs text-gray-800">
                                                {reply.user.username}
                                              </span>
                                              <span className="text-xs text-gray-500">
                                                {new Date(
                                                  reply.createdAt
                                                ).toLocaleTimeString([], {
                                                  hour: "2-digit",
                                                  minute: "2-digit",
                                                })}
                                              </span>
                                            </div>
                                            {/* Delete button for reply owner */}
                                            {reply.user._id === currentUserId && (
                                              <motion.button
                                                onClick={() => handleDeleteReply(post.id, comment._id, reply._id)}
                                                className="text-red-500 hover:text-red-700 text-xs p-1"
                                                whileHover={{ scale: 1.1 }}
                                                whileTap={{ scale: 0.9 }}
                                                title="Delete reply"
                                              >
                                                <FaTrash size={10} />
                                              </motion.button>
                                            )}
                                          </div>
                                          <p className="text-xs text-left text-gray-800">
                                            {reply.content}
                                          </p>
                                          <div className="flex items-center gap-3 mt-1">
                                            <motion.button
                                              onClick={() => handleCommentLike(post.id, reply._id)}
                                              className={`flex items-center gap-1 text-xs ${
                                                reply.likes.includes(currentUserId)
                                                  ? "text-[#611DD0] font-medium"
                                                  : "text-gray-500"
                                              } hover:text-[#611DD0] transition-colors`}
                                              whileHover={{ scale: 1.1 }}
                                              whileTap={{ scale: 0.9 }}
                                            >
                                              <BiSolidLike size={12} />
                                              <span>{reply.likes.length}</span>
                                            </motion.button>
                                            <motion.button
                                              onClick={() => startReply(post.id, comment._id)}
                                              className="flex items-center gap-1 text-xs text-gray-500 hover:text-[#611DD0] transition-colors"
                                              whileHover={{ scale: 1.1 }}
                                              whileTap={{ scale: 0.9 }}
                                            >
                                              <FaReply size={10} />
                                              <span>Reply</span>
                                            </motion.button>
                                          </div>
                                        </motion.div>
                                      </motion.div>
                                    ))}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          ))}

                          {(!commentStates[post.id]?.comments ||
                            commentStates[post.id]?.comments.length === 0) && (
                            <motion.p 
                              className="text-center text-gray-500 text-sm py-4"
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                            >
                              No comments yet. Be the first to comment!
                            </motion.p>
                          )}
                        </motion.div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Right Sidebar */}
      <motion.div 
        className="w-1/4 moodMaker sticky top-[12rem] right-10 self-start ml-16"
        variants={slideInVariants}
        initial="hidden"
        animate="visible"
        transition={{ delay: 0.5 }}
      >
        <HashtagList key={hashtagRefreshKey} />
      </motion.div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <motion.div 
            className="fixed inset-0 bg-transparent flex items-center justify-center z-[9999]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDeleteConfirm(null)}
          >
            <motion.div 
              className="bg-white rounded-lg p-6 w-96 shadow-2xl"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ type: "spring", stiffness: 200, damping: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <h3 className="text-xl font-semibold mb-4">Confirm Deletion</h3>
              <p className="text-gray-700 mb-6">
                Are you sure you want to delete this post? This action cannot be
                undone.
              </p>
              <div className="flex justify-end gap-4">
                <motion.button
                  className="px-4 py-2 text-gray-600 hover:text-gray-800"
                  onClick={() => setShowDeleteConfirm(null)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Cancel
                </motion.button>
                <motion.button
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  onClick={() => handleDeletePost(showDeleteConfirm)}
                  disabled={isDeleting === showDeleteConfirm}
                  whileHover={isDeleting !== showDeleteConfirm ? { scale: 1.05 } : {}}
                  whileTap={isDeleting !== showDeleteConfirm ? { scale: 0.95 } : {}}
                >
                  {isDeleting === showDeleteConfirm ? (
                    <>
                      <motion.div 
                        className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      ></motion.div>
                      Deleting...
                    </>
                  ) : (
                    "Delete"
                  )}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default Home;


