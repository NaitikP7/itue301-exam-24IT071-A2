const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

// POST /api/v1/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!password || typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters.',
    });
  }

  // Validate phone before hashing if provided
  if (phone !== undefined && phone !== '' && !/^\d{10}$/.test(phone)) {
    return res.status(400).json({
      success: false,
      message: 'Phone number must be exactly 10 digits.',
    });
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // Role is always forced to 'patient' regardless of client payload
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    phone: phone || undefined,
    role: 'patient',
  });

  res.status(201).json({
    success: true,
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    },
  });
});

// POST /api/v1/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Email and password are required.',
    });
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    '+password'
  );

  const isMatch = user && (await bcrypt.compare(password, user.password));
  if (!isMatch) {
    // Identical message for unknown email and wrong password
    return res.status(401).json({
      success: false,
      message: 'Invalid email or password.',
    });
  }

  const token = jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.status(200).json({
    success: true,
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

module.exports = { register, login };
