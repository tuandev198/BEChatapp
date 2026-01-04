import User from '../models/User.js';
import imgurService from '../services/imgurService.js';

// Update user profile
export const updateProfile = async (req, res) => {
  try {
    const { username, avatar } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (username) {
      // Check if username is already taken
      const existingUser = await User.findOne({ 
        username, 
        _id: { $ne: userId } 
      });
      if (existingUser) {
        return res.status(400).json({ error: 'Username already taken' });
      }
      user.username = username;
    }

    if (avatar) {
      // If avatar is base64, upload to Imgur
      if (avatar.startsWith('data:image')) {
        try {
          const base64 = avatar.split(',')[1];
          const imgurUrl = await imgurService.uploadImage(base64);
          user.avatar = imgurUrl;
        } catch (error) {
          console.error('Avatar upload error:', error);
          return res.status(500).json({ error: 'Failed to upload avatar: ' + error.message });
        }
      } else {
        // If it's already a URL, use it directly
        user.avatar = avatar;
      }
    }

    await user.save();
    const userObj = user.toObject();
    delete userObj.password;

    res.json(userObj);
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Upload avatar only
export const uploadAvatar = async (req, res) => {
  try {
    const { image } = req.body; // base64 image
    const userId = req.user._id;

    if (!image) {
      return res.status(400).json({ error: 'Image is required' });
    }

    let base64 = image;
    if (image.startsWith('data:image')) {
      base64 = image.split(',')[1];
    }

    const imgurUrl = await imgurService.uploadImage(base64);

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.avatar = imgurUrl;
    await user.save();

    res.json({ avatar: imgurUrl });
  } catch (error) {
    console.error('Upload avatar error:', error);
    res.status(500).json({ error: 'Failed to upload avatar: ' + error.message });
  }
};

