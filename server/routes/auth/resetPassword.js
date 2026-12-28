import express from "express";
import { resetPasswordWithOtp } from "../../Controllers/User.js";
import {
  validateResetPassword,
  handleValidationErrors,
} from "../../middleware/validation.js";

const router = express.Router();

router.post(
  "/",
  validateResetPassword,
  handleValidationErrors,
  async (req, res) => {
    const { email, otp, newPassword } = req.body;

    const { success, message } = await resetPasswordWithOtp(
      email,
      otp,
      newPassword,
    );
    if (!success) {
      return res.status(400).json({ success: false, message });
    }

    res.status(200).json({ success: true, message });
  },
);

export default router;
