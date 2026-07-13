const mongoose = require("mongoose");
require("dotenv").config();
const dns = require("dns");

// Set custom DNS servers to prevent querySrv ETIMEOUT on some Windows environments
try {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (err) {
  console.warn("Failed to set custom DNS servers:", err.message);
}

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || "mongodb://localhost:27017/bookmark";
    await mongoose.connect(mongoURI);
    const sanitizedURI = mongoURI.replace(/\/\/.*@/, "//<credentials>@");
    console.log("Database Connected to:", sanitizedURI);
  } catch (error) {
    console.log(" Database Connection Failed:", error.message);
  }
};

module.exports = connectDB;


