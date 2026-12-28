import express from "express";
import { sendOtp } from "../../Controllers/User.js";
import {
  validateEmail,
  handleValidationErrors,
} from "../../middleware/validation.js";

const router = express.Router();

router.post("/", validateEmail, handleValidationErrors, async (req, res) => {
  const { email } = req.body;

  const { success, message } = await sendOtp(email);
  if (!success) {
    return res.status(500).json({ success: false, message });
  }

  res.status(200).json({ success: true, message });
});

export default router;
