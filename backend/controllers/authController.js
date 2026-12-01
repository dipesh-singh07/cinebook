const bcrypt = require("bcrypt");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const getCookieOptions = require("../utils/cookieOptions");
const asyncHandler = require("../utils/asyncHandler");

const sanitizeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
});

const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(409).json({
      message: "An account with this email already exists.",
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role: "user",
  });

  const token = generateToken(user._id);
  res.cookie("token", token, getCookieOptions());

  return res.status(201).json({
    message: "Account created successfully.",
    user: sanitizeUser(user),
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user) {
    return res.status(401).json({
      message: "Invalid email or password.",
    });
  }

  const isPasswordCorrect = await bcrypt.compare(password, user.password);
  if (!isPasswordCorrect) {
    return res.status(401).json({
      message: "Invalid email or password.",
    });
  }

  const token = generateToken(user._id);
  res.cookie("token", token, getCookieOptions());

  return res.status(200).json({
    message: "Login successful.",
    user: sanitizeUser(user),
  });
});

const logoutUser = asyncHandler(async (req, res) => {
  const options = getCookieOptions();
  res.clearCookie("token", {
    httpOnly: options.httpOnly,
    secure: options.secure,
    sameSite: options.sameSite,
    path: options.path,
  });

  return res.status(200).json({
    message: "Logged out successfully.",
  });
});

const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({
    user: sanitizeUser(req.user),
  });
});

module.exports = { registerUser, loginUser, logoutUser, getMe };
