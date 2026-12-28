import express from "express";
import {
  updateProfile,
  changePassword,
  sendOtpByUserId,
  resetPasswordWithOtpByUserId,
  deleteAllUserData,
} from "../Controllers/User.js";
import { authLimiter } from "../middleware/rateLimit.js";
import {
  validateProfileUpdate,
  validatePasswordChange,
  validateAuthenticatedResetPassword,
  handleValidationErrors,
} from "../middleware/validation.js";

const router = express.Router();

router.put(
  "/profile",
  validateProfileUpdate,
  handleValidationErrors,
  async (req, res) => {
    const { name } = req.body;

    const { success, data, message } = await updateProfile(req.user._id, name);
    if (!success) {
      return res.status(500).json({ success: false, message });
    }

    res
      .status(200)
      .json({ success: true, data, message: "Profile updated successfully" });
  },
);

router.put(
  "/password",
  authLimiter,
  validatePasswordChange,
  handleValidationErrors,
  async (req, res) => {
    const { oldPassword, newPassword } = req.body;

    const { success, message } = await changePassword(
      req.user._id,
      oldPassword,
      newPassword,
    );
    if (!success) {
      return res.status(400).json({ success: false, message });
    }

    res.status(200).json({ success: true, message });
  },
);

router.post("/send-otp", authLimiter, async (req, res) => {
  const { success, message } = await sendOtpByUserId(req.user._id);
  if (!success) {
    return res.status(500).json({ success: false, message });
  }

  res.status(200).json({ success: true, message });
});

router.post(
  "/reset-password",
  authLimiter,
  validateAuthenticatedResetPassword,
  handleValidationErrors,
  async (req, res) => {
    const { otp, newPassword } = req.body;

    const { success, message } = await resetPasswordWithOtpByUserId(
      req.user._id,
      otp,
      newPassword,
    );
    if (!success) {
      return res.status(400).json({ success: false, message });
    }

    res.status(200).json({ success: true, message });
  },
);

router.delete("/data", async (req, res) => {
  const { success, message } = await deleteAllUserData(req.user._id);
  if (!success) {
    return res.status(500).json({ success: false, message });
  }

  res.status(200).json({ success: true, message });
});

export default router;
