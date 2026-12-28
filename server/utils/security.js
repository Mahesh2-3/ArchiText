import crypto from "crypto";

// Generates a cryptographically secure 6-digit numeric OTP
export const generateOtp = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

// Hashes an OTP with SHA-256 before storing or comparing
export const hashOtp = (otp) => {
  return crypto.createHash("sha256").update(String(otp)).digest("hex");
};

// Performs a timing-safe comparison between a plaintext OTP and its stored SHA-256 hash
export const verifyOtpHash = (inputOtp, storedHash) => {
  if (typeof inputOtp !== "string" || typeof storedHash !== "string") {
    return false;
  }

  const inputHash = hashOtp(inputOtp);
  const inputBuffer = Buffer.from(inputHash, "hex");
  const storedBuffer = Buffer.from(storedHash, "hex");

  if (inputBuffer.length !== storedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(inputBuffer, storedBuffer);
};

// Escapes special HTML characters to prevent injection in HTML email templates
export const escapeHtml = (value) => {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

// Returns a safe user payload stripped of sensitive fields (password, reset OTP, etc.)
export const sanitizeUser = (user) => {
  if (!user) return null;
  const plain = typeof user.toObject === "function" ? user.toObject() : user;
  return {
    _id: plain._id,
    name: plain.name,
    email: plain.email,
    createdAt: plain.createdAt,
  };
};

// Checks whether SMTP credentials are configured in the environment
export const isEmailConfigured = () => {
  return Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
};
