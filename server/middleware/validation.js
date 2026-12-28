import { body, validationResult } from "express-validator";

// Middleware to handle validation errors
export const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array(),
    });
  }
  next();
};

const passwordStrengthRule = (fieldName = "password") =>
  body(fieldName)
    .isString()
    .isLength({ min: 8, max: 128 })
    .withMessage("Password must be between 8 and 128 characters long")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d])/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
    );

// Validation rules for user registration
export const validateRegister = [
  body("name")
    .isString()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Name can only contain letters and spaces"),

  body("email")
    .isString()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),

  passwordStrengthRule("password"),
];

// Validation rules for email-only OTP endpoints
export const validateEmail = [
  body("email")
    .isString()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),
];

// Validation rules for password reset with email and OTP
export const validateResetPassword = [
  body("email")
    .isString()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),

  body("otp")
    .isString()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage("OTP must be a 6-digit code"),

  passwordStrengthRule("newPassword"),
];

// Validation rules for authenticated password reset with OTP
export const validateAuthenticatedResetPassword = [
  body("otp")
    .isString()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage("OTP must be a 6-digit code"),

  passwordStrengthRule("newPassword"),
];

// Validation rules for changing password with old password
export const validatePasswordChange = [
  body("oldPassword")
    .isString()
    .notEmpty()
    .withMessage("Old password is required"),

  passwordStrengthRule("newPassword"),
];

// Validation rules for updating profile name
export const validateProfileUpdate = [
  body("name")
    .isString()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Name must be between 2 and 50 characters")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Name can only contain letters and spaces"),
];

// Validation rules for AI chat prompts
export const validateAiChat = [
  body("userMsg")
    .isString()
    .trim()
    .isLength({ min: 1, max: 4000 })
    .withMessage("Message must be between 1 and 4000 characters"),
];

// Validation rules for login
export const validateLogin = [
  body("email")
    .isString()
    .isEmail()
    .normalizeEmail()
    .withMessage("Please provide a valid email"),

  body("password").isString().notEmpty().withMessage("Password is required"),
];

// Validation rules for project creation
export const validateProject = [
  body("title")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("Title must be between 1 and 100 characters"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage("Description must not exceed 1000 characters"),
];

// Validation rules for conversation creation
export const validateConversation = [
  body("title")
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage("Title must be between 1 and 100 characters"),
];
