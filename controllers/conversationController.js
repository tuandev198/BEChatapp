import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';

export const createPrivateConversation = async (req, res) => {
  try {
    const { memberId } = req.body;
    const userId = req.user._id;

    if (!memberId || memberId === userId.toString()) {
      return res.status(400).json({ error: 'Invalid member ID' });
    }

    // Check if conversation already exists
    const existing = await Conversation.findOne({
      type: 'private',
      members: { $all: [userId, memberId] }
    }).populate('members', 'username email avatar')
      .populate('lastMessage');

    if (existing) {
      return res.json(existing);
    }

    const conversation = new Conversation({
      type: 'private',
      members: [userId, memberId]
    });

    await conversation.save();
    await conversation.populate('members', 'username email avatar');

    res.status(201).json(conversation);
  } catch (error) {
    console.error('Create private conversation error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const createGroupConversation = async (req, res) => {
  try {
    const { name, memberIds, avatar } = req.body;
    const userId = req.user._id;

    if (!name || !memberIds || !Array.isArray(memberIds) || memberIds.length === 0) {
      return res.status(400).json({ error: 'Name and memberIds are required' });
    }

    const allMembers = [...new Set([userId.toString(), ...memberIds])];

    let avatarUrl = avatar;
    
    // If avatar is base64, upload to Imgur
    if (avatar && avatar.startsWith('data:image')) {
      try {
        const imgurService = (await import('../services/imgurService.js')).default;
        const base64 = avatar.split(',')[1];
        avatarUrl = await imgurService.uploadImage(base64);
      } catch (error) {
        console.error('Group avatar upload error:', error);
        return res.status(500).json({ error: 'Failed to upload group avatar: ' + error.message });
      }
    }

    const conversation = new Conversation({
      type: 'group',
      name,
      members: allMembers,
      admins: [userId],
      avatar: avatarUrl
    });

    await conversation.save();
    await conversation.populate('members', 'username email avatar');

    res.status(201).json(conversation);
  } catch (error) {
    console.error('Create group conversation error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Update conversation avatar
export const updateConversationAvatar = async (req, res) => {
  try {
    const { id } = req.params;
    const { avatar } = req.body;
    const userId = req.user._id;

    const conversation = await Conversation.findOne({
      _id: id,
      members: userId
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    let avatarUrl = avatar;

    // If avatar is base64, upload to Imgur
    if (avatar && avatar.startsWith('data:image')) {
      try {
        const imgurService = (await import('../services/imgurService.js')).default;
        const base64 = avatar.split(',')[1];
        avatarUrl = await imgurService.uploadImage(base64);
      } catch (error) {
        console.error('Conversation avatar upload error:', error);
        return res.status(500).json({ error: 'Failed to upload avatar: ' + error.message });
      }
    }

    conversation.avatar = avatarUrl;
    await conversation.save();
    await conversation.populate('members', 'username email avatar');

    res.json(conversation);
  } catch (error) {
    console.error('Update conversation avatar error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({
      members: userId
    })
      .populate('members', 'username email avatar')
      .populate('lastMessage')
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const getConversationById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const conversation = await Conversation.findOne({
      _id: id,
      members: userId
    })
      .populate('members', 'username email avatar')
      .populate('admins', 'username email avatar')
      .populate('lastMessage');

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    res.json(conversation);
  } catch (error) {
    console.error('Get conversation error:', error);
    res.status(500).json({ error: error.message });
  }
};

