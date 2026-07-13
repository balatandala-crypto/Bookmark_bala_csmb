const mongoose = require("mongoose");
require("dotenv").config();
const dns = require("dns");

// Set custom DNS servers to prevent querySrv ETIMEOUT on some Windows environments
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (err) {
  console.warn("Failed to set custom DNS servers:", err.message);
}

const User = require("./user");
const { hashPassword, encryptText, hashEmail } = require("./cryptoHelper");

const migrate = async () => {
  try {
    console.log("Connecting to database...");
    const mongoURI = process.env.MONGODB_URI || "mongodb://localhost:27017/bookmark";
    await mongoose.connect(mongoURI);
    const sanitizedURI = mongoURI.replace(/\/\/.*@/, "//<credentials>@");
    console.log("Connected to MongoDB at:", sanitizedURI);

    const users = await User.find();
    console.log(`Found ${users.length} users in database.`);

    let migratedCount = 0;

    for (let user of users) {
      let updated = false;

      // 1. Hash password if it is in plain text (does not contain a salt separator ':')
      if (user.password && !user.password.includes(":")) {
        console.log(`Hashing password for user: ${user.name}`);
        user.password = hashPassword(user.password);
        updated = true;
      }

      // 2. Encrypt email if it is in plain text (does not contain a salt separator ':')
      if (user.email && !user.email.includes(":")) {
        console.log(`Encrypting email for user: ${user.name}`);
        user.emailHash = hashEmail(user.email);
        user.email = encryptText(user.email);
        updated = true;
      } else if (!user.emailHash && user.email) {
        // If email is already encrypted but emailHash is missing
        console.log(`Generating email search hash for user: ${user.name}`);
        // To get the email hash we decrypt it first, then hash it
        const { decryptText } = require("./cryptoHelper");
        const decrypted = decryptText(user.email);
        user.emailHash = hashEmail(decrypted);
        updated = true;
      }

      if (updated) {
        await user.save();
        migratedCount++;
      }
    }

    console.log(`Migration complete! Successfully secured and updated ${migratedCount} legacy user records.`);
    process.exit(0);
  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exit(1);
  }
};

migrate();
