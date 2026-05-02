const User = require('../models/User');
const jwt = require('jsonwebtoken');

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  console.log('Register request body:', req.body); // DEBUG

  const { name, email, password } = req.body;

  // Validate
  if (!name || !email || !password) {
    console.log('Validation failed: missing fields', { name, email, password }); // DEBUG
    return res.status(400).json({ message: 'Please fill all fields' });
  }

  try {
    console.log('Checking if user exists:', email);
    // Check if user exists
    const userExists = await User.findOne({ email });
    console.log('User exists:', !!userExists);
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    console.log('Creating new user...');
    // Create user (bcrypt auto-hashes)
    const user = await User.create({
      name,
      email,
      password
    });
    console.log('User created:', user._id);

    if (user) {
      console.log('Generating token for user:', user._id);
      res.status(201).json({
        success: true,
        token: generateToken(user._id),
        user: { id: user._id, name: user.name, email: user.email }
      });
    }
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ message: error.message || 'Server error' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  console.log('Login request body:', req.body); // DEBUG

  const { email, password } = req.body;

  try {
    console.log('Finding user with email:', email);
    // Find user and select password
    const user = await User.findOne({ email }).select('+password');
    console.log('User found:', !!user ? 'Yes' : 'No');

    if (user) {
      const match = await user.matchPassword(password);
      console.log('Password match:', match);
      if (match) {
        res.json({
          success: true,
          token: generateToken(user._id),
          user: { id: user._id, name: user.name, email: user.email }
        });
      } else {
        console.log('Invalid password for user:', email);
        res.status(401).json({ message: 'Invalid password' });
      }
    } else {
      console.log('User not found:', email);
      res.status(401).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user profile (name, email, password)
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const { name, email, currentPassword, newPassword } = req.body;

    if (name) user.name = name;
    if (email) user.email = email;

    // If changing password, verify currentPassword
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Current password required to change password' });
      }
      const match = await user.matchPassword(currentPassword);
      if (!match) return res.status(401).json({ message: 'Current password is incorrect' });
      user.password = newPassword; // will be hashed by pre-save hook
    }

    await user.save();

    // Return updated user (without password)
    res.json({ success: true, user: { id: user._id, name: user.name, email: user.email } });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ message: 'Server error updating profile' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getProfile,
  updateProfile
};
