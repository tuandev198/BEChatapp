import Message from '../models/Message.js';
import Conversation from '../models/Conversation.js';
import imgurService from '../services/imgurService.js';

export const setupSocketIO = (io) => {
  io.on('connection', (socket) => {
    console.log(`User connected: ${socket.userId}`);

    // Join conversation room
    socket.on('join_conversation', async (conversationId) => {
      try {
        // Verify user is a member
        const conversation = await Conversation.findOne({
          _id: conversationId,
          members: socket.userId
        });

        if (conversation) {
          socket.join(conversationId);
          console.log(`User ${socket.userId} joined conversation ${conversationId}`);
        }
      } catch (error) {
        console.error('Join conversation error:', error);
      }
    });

    // Leave conversation room
    socket.on('leave_conversation', (conversationId) => {
      socket.leave(conversationId);
      console.log(`User ${socket.userId} left conversation ${conversationId}`);
    });

    // Send message
    socket.on('send_message', async (data) => {
      try {
        const { conversationId, content, images } = data;

        if (!conversationId) {
          socket.emit('error', { message: 'Conversation ID is required' });
          return;
        }

        if (!content && (!images || images.length === 0)) {
          socket.emit('error', { message: 'Message must have content or images' });
          return;
        }

        // Verify user is a member
        const conversation = await Conversation.findOne({
          _id: conversationId,
          members: socket.userId
        });

        if (!conversation) {
          socket.emit('error', { message: 'Conversation not found' });
          return;
        }

        let imageUrls = [];

        // Upload images to Imgur if provided
        if (images && images.length > 0) {
          try {
            imageUrls = await imgurService.uploadMultipleImages(images);
          } catch (error) {
            console.error('Image upload error:', error);
            socket.emit('error', { message: 'Failed to upload images: ' + error.message });
            return;
          }
        }

        // Create message
        const message = new Message({
          conversationId,
          sender: socket.userId,
          content: content || '',
          images: imageUrls,
          seenBy: [socket.userId]
        });

        await message.save();
        await message.populate('sender', 'username email avatar');
        await message.populate('seenBy', 'username');

        // Update conversation
        conversation.lastMessage = message._id;
        conversation.updatedAt = new Date();
        await conversation.save();

        // Emit to all users in the conversation room
        io.to(conversationId).emit('new_message', message);

        // Emit conversation update
        const updatedConversation = await Conversation.findById(conversationId)
          .populate('members', 'username email avatar')
          .populate('lastMessage');
        
        io.to(conversationId).emit('conversation_updated', updatedConversation);
      } catch (error) {
        console.error('Send message error:', error);
        socket.emit('error', { message: error.message });
      }
    });

    // Mark message as seen
    socket.on('mark_seen', async (data) => {
      try {
        const { messageId } = data;

        const message = await Message.findById(messageId);

        if (!message) {
          socket.emit('error', { message: 'Message not found' });
          return;
        }

        // Verify user is in the conversation
        const conversation = await Conversation.findOne({
          _id: message.conversationId,
          members: socket.userId
        });

        if (!conversation) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        // Add user to seenBy if not already there
        if (!message.seenBy.includes(socket.userId)) {
          message.seenBy.push(socket.userId);
          await message.save();
          await message.populate('seenBy', 'username');

          // Emit seen status update
          io.to(message.conversationId.toString()).emit('message_seen', {
            messageId: message._id,
            seenBy: message.seenBy
          });
        }
      } catch (error) {
        console.error('Mark seen error:', error);
        socket.emit('error', { message: error.message });
      }
    });

    // System message for group join/leave
    socket.on('system_message', async (data) => {
      try {
        const { conversationId, action, userId } = data; // action: 'join' or 'leave'

        const conversation = await Conversation.findById(conversationId);

        if (!conversation || conversation.type !== 'group') {
          socket.emit('error', { message: 'Invalid conversation' });
          return;
        }

        // Verify user is admin or the user themselves
        const isAdmin = conversation.admins.includes(socket.userId);
        const isSelf = userId === socket.userId.toString();

        if (!isAdmin && !isSelf) {
          socket.emit('error', { message: 'Access denied' });
          return;
        }

        const actionText = action === 'join' ? 'joined' : 'left';
        const systemContent = `${socket.user.username} ${actionText} the group`;

        const message = new Message({
          conversationId,
          sender: socket.userId,
          content: systemContent,
          isSystemMessage: true,
          seenBy: [socket.userId]
        });

        await message.save();
        await message.populate('sender', 'username email avatar');

        // Update conversation
        conversation.lastMessage = message._id;
        conversation.updatedAt = new Date();
        await conversation.save();

        // Emit system message
        io.to(conversationId).emit('new_message', message);
        io.to(conversationId).emit('conversation_updated', conversation);
      } catch (error) {
        console.error('System message error:', error);
        socket.emit('error', { message: error.message });
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.userId}`);
    });
  });
};

