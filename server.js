const express = require("express");
const cors = require("cors");
const connectDB = require("./db");
const User = require("./user");
const Bookmark = require("./bookmark");
const { hashPassword, verifyPassword, encryptText, decryptText, hashEmail } = require("./cryptoHelper");
const app = express();
app.use(express.json());
app.use(cors());

connectDB();
app.get("/", (req, res) => {
  res.send("Backend is Running 🚀");
});

// Auth Endpoints
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Please fill in all fields" });
    }
    const hash = hashEmail(email);
    const existingUser = await User.findOne({
      $or: [
        { emailHash: hash },
        { name: { $regex: new RegExp(`^${name}$`, "i") } }
      ]
    });
    if (existingUser) {
      if (existingUser.name.toLowerCase() === name.toLowerCase()) {
        return res.status(400).json({ error: "Username is already taken" });
      }
      return res.status(400).json({ error: "Email already registered" });
    }
    const newUser = new User({
      name,
      email: encryptText(email),
      emailHash: hash,
      password: hashPassword(password)
    });
    await newUser.save();
    res.json({
      message: "Registration successful",
      user: { id: newUser._id, name: newUser.name, email, avatar: newUser.avatar }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: "Please fill in all fields" });
    }

    let user = null;
    let targetEmail = "";

    // 1. Check if the identifier is an email (contains '@')
    if (identifier.includes("@")) {
      targetEmail = identifier;
      const hash = hashEmail(identifier);
      user = await User.findOne({ emailHash: hash });
      
      // Legacy fallback for plain-text email lookup
      if (!user) {
        user = await User.findOne({ email: identifier });
      }
    } else {
      // 2. Otherwise search by username (case-insensitive)
      user = await User.findOne({ name: { $regex: new RegExp(`^${identifier}$`, "i") } });
    }

    if (!user) {
      return res.status(400).json({ error: "Invalid username, email, or password" });
    }

    // Verify password: check hash first, fall back to plain-text check for legacy accounts
    const isPasswordValid = verifyPassword(password, user.password) || user.password === password;
    if (!isPasswordValid) {
      return res.status(400).json({ error: "Invalid username, email, or password" });
    }

    // Resolve plain text email
    targetEmail = user.email.includes(":") ? decryptText(user.email) : user.email;

    // Auto-migrate legacy user to secure encryption format on successful login
    if (!user.emailHash) {
      user.emailHash = hashEmail(targetEmail);
      user.email = encryptText(targetEmail);
      if (!user.password.includes(":")) {
        user.password = hashPassword(password);
      }
      await user.save();
    }

    res.json({
      message: "Login successful",
      user: { id: user._id, name: user.name, email: targetEmail, avatar: user.avatar }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Bookmark Endpoints
app.post("/api/bookmarks", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized: User ID is required in X-User-Id header" });
    }
    const { title, url, category, course, cost, priority } = req.body;
    const newBookmark = new Bookmark({ 
      title, 
      url, 
      category, 
      course, 
      cost, 
      priority, 
      userId 
    });
    await newBookmark.save();
    res.json(newBookmark);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/api/bookmarks", async (req, res) => {
  try {
    const userId = req.headers["x-user-id"];
    if (!userId) {
      return res.status(401).json({ error: "Unauthorized: User ID is required in X-User-Id header" });
    }
    const bookmarks = await Bookmark.find({ userId }).sort({ createdAt: -1 });
    res.json(bookmarks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/bookmarks/:id", async (req, res) => {
  try {
    const updatedBookmark = await Bookmark.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updatedBookmark);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete("/api/bookmarks/:id", async (req, res) => {
  try {
    await Bookmark.findByIdAndDelete(req.params.id);
    res.json({ message: "Bookmark deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// User Endpoints (General/Compatibility API)
app.post("/api/users", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const hash = hashEmail(email);
    const newUser = new User({
      name,
      email: encryptText(email),
      emailHash: hash,
      password: hashPassword(password)
    });
    await newUser.save();
    res.json({
      _id: newUser._id,
      name: newUser.name,
      email: email,
      avatar: newUser.avatar
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get("/api/users", async (req, res) => {
  try {
    const users = await User.find().select("-password");
    const sanitized = users.map(u => ({
      _id: u._id,
      name: u.name,
      email: decryptText(u.email),
      avatar: u.avatar
    }));
    res.json(sanitized);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/users/:id", async (req, res) => {
  const updateData = { ...req.body };
  if (updateData.email) {
    updateData.emailHash = hashEmail(updateData.email);
    updateData.email = encryptText(updateData.email);
  }
  if (updateData.password) {
    updateData.password = hashPassword(updateData.password);
  }
  const updatedUser = await User.findByIdAndUpdate(req.params.id, updateData, { new: true });
  res.json({
    _id: updatedUser._id,
    name: updatedUser.name,
    email: decryptText(updatedUser.email),
    avatar: updatedUser.avatar
  });
});

app.delete("/api/users/:id", async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ message: "User deleted" });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(` Server running at http://localhost:${PORT}`);
});
