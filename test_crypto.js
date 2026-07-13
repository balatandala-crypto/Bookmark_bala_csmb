const { hashPassword, verifyPassword } = require("./cryptoHelper");

const originalPassword = "mySecurePassword123";
const hashed = hashPassword(originalPassword);

console.log("Original:", originalPassword);
console.log("Hashed:", hashed);

const isValid = verifyPassword(originalPassword, hashed);
console.log("Is Valid (should be true):", isValid);

const isInvalid = verifyPassword("wrongpassword", hashed);
console.log("Is Invalid (should be false):", isInvalid);
