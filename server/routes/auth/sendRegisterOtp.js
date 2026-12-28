import express from "express";
import { sendRegistrationOtp } from "../../Controllers/Auth.js";
import {
  validateEmail,
  handleValidationErrors,
} from "../../middleware/validation.js";

const router = express.Router();

router.post("/", validateEmail, handleValidationErrors, async (req, res) => {
  const { email } = req.body;

  const { success, message } = await sendRegistrationOtp(email);
  if (!success) {
    return res.status(400).json({ success: false, message });
  }

  res.status(200).json({ success: true, message });
});

export default router;
