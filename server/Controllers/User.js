import logger from "../lib/logger.js";
import User from "../models/User.js";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import Project from "../models/Project.js";
import Message from "../models/Message.js";
import {
  generateOtp,
  hashOtp,
  verifyOtpHash,
  isEmailConfigured,
} from "../utils/security.js";

// Update Profile Name
export const updateProfile = async (userId, newName) => {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { name: newName },
      { new: true }
    );
    if (!updatedUser) {
      return { success: false, message: "User not found" };
    }
    return { success: true, data: { name: updatedUser.name, email: updatedUser.email } };
  } catch (error) {
    logger.error(error);
    return { success: false, message: "Internal server error" };
  }
};

// Change Password using Old Password
export const changePassword = async (userId, oldPassword, newPassword) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, message: "User not found" };
    }
    
    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return { success: false, message: "Incorrect old password" };
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    user.password = hashedPassword;
    await user.save();

    return { success: true, message: "Password updated successfully" };
  } catch (error) {
    logger.error(error);
    return { success: false, message: "Internal server error" };
  }
};

// Internal helper to generate, hash, save, and email a password reset OTP
const issueResetOtp = async (user) => {
  if (!isEmailConfigured()) {
    logger.error("Email SMTP credentials are not configured");
    return {
      success: false,
      message: "Email service is not configured on the server.",
    };
  }

  const otp = generateOtp();
  const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 mins expiry

  user.resetOtp = hashOtp(otp);
  user.resetOtpExpiry = expiry;
  await user.save();

  const transporter = nodemailer.createTransport({
    service: "Gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_USER,
    to: user.email,
    subject: "Password Reset OTP - ArchiText",
    text: `Your OTP to reset the password is: ${otp}\n\nIt is valid for 10 minutes.`,
  };

  await transporter.sendMail(mailOptions);

  return { success: true, message: "OTP sent to your email" };
};

// Internal helper to verify a hashed reset OTP and update the user's password
const applyPasswordResetWithOtp = async (user, otp, newPassword) => {
  if (!user.resetOtp || !user.resetOtpExpiry) {
    return { success: false, message: "No active OTP found. Please request a new one." };
  }

  if (new Date() > user.resetOtpExpiry) {
    user.resetOtp = null;
    user.resetOtpExpiry = null;
    await user.save();
    return { success: false, message: "OTP has expired" };
  }

  if (!verifyOtpHash(otp, user.resetOtp)) {
    return { success: false, message: "Invalid OTP" };
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  // Clear OTP and set new password
  user.password = hashedPassword;
  user.resetOtp = null;
  user.resetOtpExpiry = null;
  await user.save();

  return { success: true, message: "Password updated successfully" };
};

// Generate and Send OTP by email (unauthenticated forgot-password flow)
export const sendOtp = async (email) => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      // Return generic success response to prevent account enumeration
      return {
        success: true,
        message: "If an account with that email exists, an OTP has been sent.",
      };
    }

    return await issueResetOtp(user);
  } catch (error) {
    logger.error(error);
    return {
      success: false,
      message: "Failed to send OTP to email. Check server configuration.",
    };
  }
};

// Generate and Send OTP for authenticated user (never trusts client-supplied email)
export const sendOtpByUserId = async (userId) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, message: "User not found" };
    }

    return await issueResetOtp(user);
  } catch (error) {
    logger.error(error);
    return {
      success: false,
      message: "Failed to send OTP to email. Check server configuration.",
    };
  }
};

// Reset Password with OTP by email (unauthenticated reset-password flow)
export const resetPasswordWithOtp = async (email, otp, newPassword) => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      return { success: false, message: "Invalid or expired OTP" };
    }

    return await applyPasswordResetWithOtp(user, otp, newPassword);
  } catch (error) {
    logger.error(error);
    return { success: false, message: "Internal server error" };
  }
};

// Reset Password with OTP for authenticated user
export const resetPasswordWithOtpByUserId = async (userId, otp, newPassword) => {
  try {
    const user = await User.findById(userId);
    if (!user) {
      return { success: false, message: "User not found" };
    }

    return await applyPasswordResetWithOtp(user, otp, newPassword);
  } catch (error) {
    logger.error(error);
    return { success: false, message: "Internal server error" };
  }
};

// Delete all user data (projects and messages)
export const deleteAllUserData = async (userId) => {
  try {
    const projects = await Project.find({ userId });
    const projectIds = projects.map((p) => p._id);

    await Message.deleteMany({ projectId: { $in: projectIds } });
    await Project.deleteMany({ userId });

    return { success: true, message: "All user data deleted successfully" };
  } catch (error) {
    logger.error(error);
    return { success: false, message: "Internal server error" };
  }
};
