import MaleAvatar from "../../../public/images/Male Avatar.png";
import FemaleAvatar from "../../../public/images/Female Avatar.webp";
import DefaultAvatar from "../../../public/images/default.jpg";

export const getAvatarByGender = (gender: string) => {
  if (gender?.toLowerCase() === "male") return MaleAvatar;
  else if (gender?.toLowerCase() === "female") return FemaleAvatar;
  else return DefaultAvatar;
};