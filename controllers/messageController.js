import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import imgurService from '../services/imgurService.js';

export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;
    const { page = 1, limit = 50 } = req.query;

    // Verify user is a member of the conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      members: userId
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find({ conversationId })
      .populate('sender', 'username email avatar')
      .populate('seenBy', 'username')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip(skip);

    res.json(messages.reverse()); // Return in chronological order
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const createMessage = async (req, res) => {
  try {
    const { conversationId, content, images } = req.body;
    const userId = req.user._id;

    if (!conversationId) {
      return res.status(400).json({ error: 'Conversation ID is required' });
    }

    if (!content && (!images || images.length === 0)) {
      return res.status(400).json({ error: 'Message must have content or images' });
    }

    // Verify user is a member of the conversation
    const conversation = await Conversation.findOne({
      _id: conversationId,
      members: userId
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    let imageUrls = [];

    // Upload images to Imgur if provided
    if (images && images.length > 0) {
      try {
        imageUrls = await imgurService.uploadMultipleImages(images);
      } catch (error) {
        console.error('Image upload error:', error);
        return res.status(500).json({ error: 'Failed to upload images: ' + error.message });
      }
    }

    // Create message
    const message = new Message({
      conversationId,
      sender: userId,
      content: content || '',
      images: imageUrls,
      seenBy: [userId] // Sender has seen their own message
    });

    await message.save();
    await message.populate('sender', 'username email avatar');
    await message.populate('seenBy', 'username');

    // Update conversation's lastMessage and updatedAt
    conversation.lastMessage = message._id;
    conversation.updatedAt = new Date();
    await conversation.save();

    res.status(201).json(message);
  } catch (error) {
    console.error('Create message error:', error);
    res.status(500).json({ error: error.message });
  }
};

export const markMessageAsSeen = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    // Verify user is in the conversation
    const conversation = await Conversation.findOne({
      _id: message.conversationId,
      members: userId
    });

    if (!conversation) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Add user to seenBy if not already there
    if (!message.seenBy.includes(userId)) {
      message.seenBy.push(userId);
      await message.save();
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Mark message as seen error:', error);
    res.status(500).json({ error: error.message });
  }
};

