// src/components/Sidebar.tsx
import React, { useState, useEffect } from "react";
import { FaHome, FaEnvelope, FaPaintBrush, FaSignOutAlt } from "react-icons/fa";
import { FiPlus } from "react-icons/fi";
import IconWithLoading from "./IconWithLoading";
import { useLocation, useNavigate } from "react-router-dom";
import "./sidebar.css";
import type { RootState } from "../../redux/store";

import toyHome from "../../../public/images/toyhome.png";
import createPost from "../../../public/images/CreatePosts.png";
import messageImgIcon from "../../../public/images/messages.png";
import themes from "../../../public/images/themes.png";
import logout from "../../../public/images/logout.png";
import { logout as performLogout } from "../../api/auth";
import { useSelector, useDispatch } from "react-redux";
import { clearUserData, setUserProfile } from "../../redux/slices/userSlice";
import { getUserProfile } from "../../api/user";
import { clearUser } from "../../redux/slices/authSlice";
import { clearNotifications } from "../../redux/slices/notificationSlice";
import { setActiveChat, setCurrentConversationId, setUnreadMessageCount } from "../../redux/slices/messageSlice";
import { useGetUnreadMessageCountQuery } from "../../services/messageApi";
import { socketService } from "../../services/socketServices";
import contacts from "../../../public/images/contacts.png"
import pendingRequest from "../../../public/images/friend request.png"

// Helper function to render profile picture or initials
const renderProfilePicture = (profilePicture: string, fullname: string, style: React.CSSProperties) => {
  // Check if it's initials format
  if (profilePicture?.startsWith('initials:')) {
    const initials = profilePicture.replace('initials:', '');
    return (
      <div
        style={{
          ...style,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '16px',
        }}
      >
        {initials}
      </div>
    );
  }
  
  // If it's a URL, use IconWithLoading
  if (profilePicture) {
    return (
      <IconWithLoading
        src={profilePicture}
        alt="Profile"
        fallbackIcon={
          <div
            style={{
              ...style,
              background: "#F5F6FA",
            }}
          />
        }
        style={style}
      />
    );
  }
  
  // Fallback: Generate initials from fullname
  if (fullname) {
    const names = fullname.trim().split(' ');
    const initials = names.length >= 2 
      ? names[0][0] + names[names.length - 1][0] 
      : names[0][0] + (names[0][1] || '');
    
    return (
      <div
        style={{
          ...style,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontWeight: 'bold',
          fontSize: '16px',
        }}
      >
        {initials.toUpperCase()}
      </div>
    );
  }
  
  // Final fallback to placeholder
  return (
    <div
      style={{
        ...style,
        background: "#F5F6FA",
      }}
    />
  );
};

const Sidebar = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [tooltip, setTooltip] = useState<{
    text: string;
    top: number;
    left: number;
  } | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  // Redux user data
  const { profilePicture, fullname, username } = useSelector(
    (state: RootState) => state.user
  );
  
  // Get unread message count from Redux
  const unreadMessageCount = useSelector((state: RootState) => 
    state.message.unreadMessageCount
  );

  // Fetch initial unread message count from API
  const { data: unreadCountData } = useGetUnreadMessageCountQuery();

  // Initialize unread message count from API
  useEffect(() => {
    if (unreadCountData?.success && typeof unreadCountData.count === 'number') {
      dispatch(setUnreadMessageCount(unreadCountData.count));
    }
  }, [unreadCountData, dispatch]);

  useEffect(() => {
    if (location.pathname === "/messages") {
      setIsCollapsed(true);
    }
  }, [location.pathname]);

  // Fetch user profile data on component mount
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        const userProfile = await getUserProfile();
        if (userProfile.success) {
          dispatch(setUserProfile({
            _id: localStorage.getItem("userId") || "",
            profilePicture: userProfile.profilePicture,
            coverImage: userProfile.coverImage,
            username: userProfile.username,
            email: userProfile.email,
            gender: userProfile.gender,
            vibe: userProfile.vibe,
            fullname: userProfile.fullname,
            dob: userProfile.dob,
            vibeDescription: userProfile.vibeDescription,
            aboutMe: userProfile.aboutMe,
            followers: userProfile.followers,
            following: userProfile.following,
            postsCount: userProfile.postsCount,
          }));
        }
      } catch (error) {
        console.error("Failed to fetch user profile:", error);
      }
    };

    // Only fetch if we have a user ID (user is logged in)
    const userId = localStorage.getItem("userId");
    if (userId) {
      fetchUserProfile();
    }
  }, [dispatch]);

  // Listen for user deletion events to update follower/following counts
  useEffect(() => {
    const handleUserDeleted = (data: { deletedUserId: string; deletedUsername: string; message: string }) => {
      console.log(`🗑️ Updating sidebar for deleted user: ${data.deletedUsername}`);
      
      // Refresh user profile to get updated follower/following counts
      const fetchUpdatedProfile = async () => {
        try {
          const userProfile = await getUserProfile();
          if (userProfile.success) {
            dispatch(setUserProfile({
              _id: localStorage.getItem("userId") || "",
              profilePicture: userProfile.profilePicture,
              coverImage: userProfile.coverImage,
              username: userProfile.username,
              email: userProfile.email,
              gender: userProfile.gender,
              vibe: userProfile.vibe,
              fullname: userProfile.fullname,
              dob: userProfile.dob,
              vibeDescription: userProfile.vibeDescription,
              aboutMe: userProfile.aboutMe,
              followers: userProfile.followers,
              following: userProfile.following,
              postsCount: userProfile.postsCount,
            }));
          }
        } catch (error) {
          console.error("Failed to refresh user profile after user deletion:", error);
        }
      };

      fetchUpdatedProfile();
    };

    // Add listeners for both individual and global user deletion events
    socketService.onUserDeleted(handleUserDeleted);
    socketService.onUserAccountDeleted(handleUserDeleted);

    return () => {
      socketService.offUserDeleted(handleUserDeleted);
      socketService.offUserAccountDeleted(handleUserDeleted);
    };
  }, [dispatch]);

  const sidebarStyle: React.CSSProperties = {
    background: "#611DD0",
    color: "#fff",
    padding: "16px",
    borderRadius: "0 45px 45px 45px",
    height: "calc(97vh - 80px)",
    width: isCollapsed ? "70px" : "250px",
    position: "absolute",
    top: "98px",
    left: "2px",
    display: "flex",
    flexDirection: "column",
    alignItems: isCollapsed ? "center" : "flex-start",
    transition: "width 0.3s ease",
    overflowY: "auto",
    scrollbarWidth: "none",
  };

  const profileStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    padding: "10px",
    borderBottom: "2px solid #F5F6FA",
    marginBottom: "15px",
    width: isCollapsed ? "50px" : "210px",
    justifyContent: isCollapsed ? "center" : "flex-start",
  };

  const linkStyle = (path: string): React.CSSProperties => ({
    display: "flex",
    alignItems: "center",
    justifyContent: isCollapsed ? "center" : "flex-start",
    textDecoration: "none",
    margin: "15px 10px",
    padding: "10px",
    borderRadius: "50px",
    width: isCollapsed ? "50px" : "210px",
    background: location.pathname === path ? "#F5F6FA" : "transparent",
    color: location.pathname === path ? "#611DD0" : "#F5F6FA",
    fontSize: "16px",
    position: "relative",
    transition: "all 0.3s ease-in",
    cursor: "pointer",
  });

  const showTooltip = (e: React.MouseEvent<HTMLElement>, text: string) => {
    if (!isCollapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      text,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideTooltip = () => setTooltip(null);

  const handleLogout = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    try {
      // Disconnect socket first to update online status
      if (socketService.getSocket()) {
        socketService.disconnect();
      }
      
      // Clear Redux state
      dispatch(clearUserData());
      dispatch(clearUser());
      dispatch(clearNotifications());
      dispatch(setActiveChat(""));
      dispatch(setCurrentConversationId(null));
      
      // Call logout API (this will also clear localStorage completely)
      await performLogout();
      
      // Navigate to login
      navigate("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      
      // Even if API fails, ensure complete cleanup
      if (socketService.getSocket()) {
        socketService.disconnect();
      }
      
      dispatch(clearUserData());
      dispatch(clearUser());
      dispatch(clearNotifications());
      dispatch(setActiveChat(""));
      dispatch(setCurrentConversationId(null));
      
      // Force clear all localStorage
      localStorage.clear();
      
      navigate("/login");
    }
  };

  const handleNavigate = (path: string) => {
    if (path === "/messages") {
      setIsCollapsed(true);
    } else if (!isCollapsed && path !== location.pathname) {
      setIsCollapsed(false);
    }
    navigate(path);
  };

  return (
    <>
      <div style={sidebarStyle}>
        {/* Profile Section */}
        <div style={profileStyle}>
          {renderProfilePicture(
            profilePicture || "",
            fullname || "",
            {
              width: "40px",
              height: "40px",
              borderRadius: "50%",
              marginRight: isCollapsed ? "0" : "10px",
            }
          )}
          {!isCollapsed && (
            <div>
              <div style={{ fontWeight: "bold" }}>{fullname || "No Name"}</div>
              <div style={{ fontSize: "14px", color: "#F5F6FA" }}>
                @{username || "No Username"}
              </div>
            </div>
          )}
        </div>

        {/* Links */}
        <a
          style={linkStyle("/home")}
          onClick={(e) => {
            e.preventDefault();
            handleNavigate("/home");
          }}
          onMouseEnter={(e) => showTooltip(e, "Home")}
          onMouseLeave={hideTooltip}
        >
          <IconWithLoading
            src={toyHome}
            alt="Home"
            fallbackIcon={<FaHome size={23.5} />}
            style={{ width: "38px", marginRight: isCollapsed ? "0" : "10px" }}
          />
          {!isCollapsed && "Home"}
        </a>

        <a
          style={linkStyle("/create-post")}
          onClick={(e) => {
            e.preventDefault();
            handleNavigate("/create-post");
          }}
          onMouseEnter={(e) => showTooltip(e, "Create Post")}
          onMouseLeave={hideTooltip}
        >
          <IconWithLoading
            src={createPost}
            alt="+ Create Post"
            fallbackIcon={<FiPlus size={24} />}
            style={{ width: "38px", marginRight: isCollapsed ? "0" : "10px" }}
          />
          {!isCollapsed && "Create Post"}
        </a>

        <a
          style={linkStyle("/messages")}
          onClick={(e) => {
            e.preventDefault();
            handleNavigate("/messages");
          }}
          onMouseEnter={(e) => showTooltip(e, "Messages")}
          onMouseLeave={hideTooltip}
        >
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <IconWithLoading
              src={messageImgIcon}
              alt="Messages"
              fallbackIcon={<FaEnvelope size={23.5} />}
              style={{ width: "38px", marginRight: isCollapsed ? "0" : "10px" }}
            />
            {unreadMessageCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-5px',
                right: isCollapsed ? '-5px' : '0px',
                backgroundColor: '#ff0000',
                color: 'white',
                borderRadius: '50%',
                minWidth: '22px',
                height: '22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 'bold',
                border: '2px solid white',
                padding: '0 4px',
                zIndex: 10,
                boxShadow: '0 2px 4px rgba(0,0,0,0.3)'
              }}>
                {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
              </span>
            )}
          </div>
          {!isCollapsed && "Messages"}
        </a>

        <button
          onClick={() => {
            if (location.pathname !== "/messages") {
              setIsCollapsed(!isCollapsed);
            }
          }}
          style={{
            marginTop: "15px",
            background: "#F5F6FA",
            border: "none",
            borderRadius: "50%",
            width: "40px",
            height: "40px",
            cursor:
              location.pathname === "/messages" ? "not-allowed" : "pointer",
            color: "#611DD0",
            alignSelf: "center",
            opacity: location.pathname === "/messages" ? 0.5 : 1,
          }}
          onMouseEnter={(e) =>
            showTooltip(e, isCollapsed ? "Open Sidebar" : "Close Sidebar")
          }
          onMouseLeave={hideTooltip}
          disabled={location.pathname === "/messages"}
        >
          {isCollapsed ? "→" : "←"}
        </button>

        <a
          style={linkStyle("/themes")}
          onClick={(e) => {
            e.preventDefault();
            handleNavigate("/themes");
          }}
          onMouseEnter={(e) => showTooltip(e, "Themes")}
          onMouseLeave={hideTooltip}
        >
          <IconWithLoading
            src={themes}
            alt="Themes"
            fallbackIcon={<FaPaintBrush size={25} />}
            style={{ width: "38px", marginRight: isCollapsed ? "0" : "10px" }}
          />
          {!isCollapsed && "Themes"}
        </a>

        <a
          href="/follow_request"
          style={linkStyle("/PendingRequest")}
          onClick={(e) => {
            e.preventDefault();
            handleNavigate("/follow_request");
          }}
          onMouseEnter={(e) => showTooltip(e, "Follow Request")}
          onMouseLeave={hideTooltip}
        >
          <IconWithLoading
            src={pendingRequest}
            alt="Follow Request"
            fallbackIcon={<FaPaintBrush size={25} />}
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              marginRight: isCollapsed ? "0" : "10px",
            }}
          />
          {!isCollapsed && "Follow Request"}
        </a>

        <a
          href="/contact"
          style={linkStyle("/contacts")}
          onClick={(e) => {
            e.preventDefault();
            handleNavigate("/contacts");
          }}
          onMouseEnter={(e) => showTooltip(e, "Contacts")}
          onMouseLeave={hideTooltip}
        >
          <IconWithLoading
            src={contacts}
            alt="Contact"
            fallbackIcon={<FaEnvelope size={23.5} />}
            style={{
              width: "38px",
              height: "38px",
              borderRadius: "50%",
              marginRight: isCollapsed ? "0" : "10px",
            }}
          />
          {!isCollapsed && "Contacts"}
        </a>

        <a
          style={linkStyle("/logout")}
          onClick={handleLogout}
          onMouseEnter={(e) => showTooltip(e, "Logout")}
          onMouseLeave={hideTooltip}
        >
          <IconWithLoading
            src={logout}
            alt="Logout"
            fallbackIcon={<FaSignOutAlt size={23.5} />}
            style={{ width: "38px", marginRight: isCollapsed ? "0" : "10px" }}
          />
          {!isCollapsed && "Logout"}
        </a>
      </div>

      {/* Tooltip Renderer */}
      {tooltip && (
        <div
          style={{
            position: "fixed",
            top: `${tooltip.top}px`,
            left: `${tooltip.left}px`,
            transform: "translateY(-50%)",
            background: "#fff",
            color: "#611DD0",
            padding: "5px 10px",
            borderRadius: "5px",
            whiteSpace: "nowrap",
            boxShadow: "0 2px 5px rgba(0,0,0,0.2)",
            zIndex: 9999,
          }}
        >
          {tooltip.text}
        </div>
      )}
    </>
  );
};

export default Sidebar;