const crypto = require("crypto");

// Secret key generated from a static seed string (must be 32 bytes for aes-256-cbc)
const ENCRYPTION_KEY = crypto.createHash("sha256").update("referee-mark-secret-seed-key-2026").digest();
const IV_LENGTH = 16;

// Hash password with a secure salt
const hashPassword = (password) => {
  if (!password) return "";
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return `${salt}:${hash}`;
};

// Verify password match
const verifyPassword = (password, storedPassword) => {
  if (!password || !storedPassword || !storedPassword.includes(":")) return false;
  const [salt, hash] = storedPassword.split(":");
  const verifyHash = crypto.pbkdf2Sync(password, salt, 1000, 64, "sha512").toString("hex");
  return hash === verifyHash;
};

// Encrypt plaintext email string using AES-256-CBC
const encryptText = (text) => {
  if (!text) return "";
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString("hex") + ":" + encrypted.toString("hex");
};

// Decrypt ciphertext email string using AES-256-CBC
const decryptText = (text) => {
  if (!text || !text.includes(":")) return text;
  try {
    const textParts = text.split(":");
    const iv = Buffer.from(textParts.shift(), "hex");
    const encryptedText = Buffer.from(textParts.join(":"), "hex");
    const decipher = crypto.createDecipheriv("aes-256-cbc", ENCRYPTION_KEY, iv);
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    return decrypted.toString();
  } catch (err) {
    console.error("Decryption failed:", err.message);
    return text; // Return raw value if not encrypted
  }
};

// Hash email address with SHA-256 for secure, indexable lookups
const hashEmail = (email) => {
  if (!email) return "";
  return crypto.createHash("sha256").update(email.toLowerCase().trim()).digest("hex");
};

module.exports = {
  hashPassword,
  verifyPassword,
  encryptText,
  decryptText,
  hashEmail
};
