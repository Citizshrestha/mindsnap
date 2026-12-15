import axiosClient from "./axiosClient";

interface UserProfileResponse {
  success: boolean;
  username: string;
  fullname: string;
  email: string;
  gender: string;
  dob: string;
  profilePicture: string;
  coverImage: string;
  aboutMe: string;
  vibe: string;
  vibeDescription: string;
  postsCount: number;
  followers: number;
  following: number;
}

export const getUserProfile = async (): Promise<UserProfileResponse> => {
  const response = await axiosClient.get('/api/users/profile');
  return response.data;
};

// User deletion functions
export const deactivateAccount = async (userId: string) => {
  const response = await axiosClient.patch(`/api/user-deletion/deactivate/${userId}`);
  return response.data;
};

export const deleteAccount = async (userId: string) => {
  const response = await axiosClient.delete(`/api/user-deletion/delete/${userId}`);
  return response.data;
};
