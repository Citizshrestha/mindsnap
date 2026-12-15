// models/userTag.model.js
import mongoose from "mongoose";

const userTagSchema = new mongoose.Schema(
  {
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
    },
    comment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Comment",
    },
    taggedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    taggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    isNotified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Index for efficient querying
userTagSchema.index({ taggedUser: 1, post: 1 });
userTagSchema.index({ taggedUser: 1, comment: 1 });

export const UserTag = mongoose.model("UserTag", userTagSchema);