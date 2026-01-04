import express from 'express';
import { authenticate } from '../middleware/auth.js';
import User from '../models/User.js';
import { updateProfile, uploadAvatar } from '../controllers/userController.js';

const router = express.Router();

router.use(authenticate);

// Get all users (for creating conversations)
router.get('/', async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('username email avatar')
      .limit(100);

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get current user profile
router.get('/me', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Update profile
router.put('/me', updateProfile);

// Upload avatar
router.post('/me/avatar', uploadAvatar);

// Get user by ID
router.get('/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;

