import Friend from '../models/Friend.js';
import User from '../models/User.js';

// Send friend request
export const sendFriendRequest = async (req, res) => {
  try {
    const { recipientId } = req.body;
    const requesterId = req.user._id;

    console.log('Send friend request:', { recipientId, requesterId: requesterId.toString() });

    if (!recipientId) {
      return res.status(400).json({ error: 'Recipient ID is required' });
    }

    if (requesterId.toString() === recipientId.toString()) {
      return res.status(400).json({ error: 'Cannot send friend request to yourself' });
    }

    // Check if recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if friend request already exists
    const existing = await Friend.findOne({
      $or: [
        { requester: requesterId, recipient: recipientId },
        { requester: recipientId, recipient: requesterId }
      ]
    });

    if (existing) {
      if (existing.status === 'accepted') {
        return res.status(400).json({ error: 'Already friends' });
      }
      if (existing.status === 'pending') {
        // Check who sent the request
        if (existing.requester.toString() === requesterId.toString()) {
          return res.status(400).json({ error: 'Friend request already sent' });
        } else {
          // The other person sent the request, auto-accept it
          existing.status = 'accepted';
          await existing.save();
          await existing.populate('requester recipient', 'username email avatar');
          return res.json(existing);
        }
      }
      // If rejected, update to pending
      existing.status = 'pending';
      existing.requester = requesterId;
      existing.recipient = recipientId;
      await existing.save();
      await existing.populate('requester recipient', 'username email avatar');
      return res.json(existing);
    }

    // Create new friend request
    try {
      const friendRequest = new Friend({
        requester: requesterId,
        recipient: recipientId,
        status: 'pending'
      });

      await friendRequest.save();
      await friendRequest.populate('requester recipient', 'username email avatar');
      res.status(201).json(friendRequest);
    } catch (saveError) {
      // Handle duplicate key error (unique index)
      if (saveError.code === 11000) {
        // Try to find the existing document
        const duplicate = await Friend.findOne({
          $or: [
            { requester: requesterId, recipient: recipientId },
            { requester: recipientId, recipient: requesterId }
          ]
        });
        if (duplicate) {
          await duplicate.populate('requester recipient', 'username email avatar');
          return res.json(duplicate);
        }
      }
      throw saveError;
    }
  } catch (error) {
    console.error('Send friend request error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      name: error.name
    });
    res.status(500).json({ error: error.message || 'Failed to send friend request' });
  }
};

// Accept friend request
export const acceptFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    const friendRequest = await Friend.findById(requestId);

    if (!friendRequest) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (friendRequest.recipient.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Not authorized to accept this request' });
    }

    if (friendRequest.status !== 'pending') {
      return res.status(400).json({ error: 'Friend request is not pending' });
    }

    friendRequest.status = 'accepted';
    await friendRequest.save();
    await friendRequest.populate('requester recipient', 'username email avatar');

    res.json(friendRequest);
  } catch (error) {
    console.error('Accept friend request error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Reject friend request
export const rejectFriendRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const userId = req.user._id;

    const friendRequest = await Friend.findById(requestId);

    if (!friendRequest) {
      return res.status(404).json({ error: 'Friend request not found' });
    }

    if (friendRequest.recipient.toString() !== userId.toString()) {
      return res.status(403).json({ error: 'Not authorized to reject this request' });
    }

    friendRequest.status = 'rejected';
    await friendRequest.save();

    res.json({ success: true });
  } catch (error) {
    console.error('Reject friend request error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get friends list
export const getFriends = async (req, res) => {
  try {
    const userId = req.user._id;

    const friends = await Friend.find({
      status: 'accepted',
      $or: [
        { requester: userId },
        { recipient: userId }
      ]
    })
      .populate('requester recipient', 'username email avatar')
      .sort({ updatedAt: -1 });

    // Transform to return friend user objects
    const friendsList = friends.map(friend => {
      const friendUser = friend.requester._id.toString() === userId.toString() 
        ? friend.recipient 
        : friend.requester;
      return {
        ...friendUser.toObject(),
        friendshipId: friend._id
      };
    });

    res.json(friendsList);
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get pending friend requests (received)
export const getPendingRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const pendingRequests = await Friend.find({
      recipient: userId,
      status: 'pending'
    })
      .populate('requester', 'username email avatar')
      .sort({ createdAt: -1 });

    res.json(pendingRequests);
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Get sent friend requests
export const getSentRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const sentRequests = await Friend.find({
      requester: userId,
      status: 'pending'
    })
      .populate('recipient', 'username email avatar')
      .sort({ createdAt: -1 });

    res.json(sentRequests);
  } catch (error) {
    console.error('Get sent requests error:', error);
    res.status(500).json({ error: error.message });
  }
};

// Unfriend
export const unfriend = async (req, res) => {
  try {
    const { friendId } = req.params;
    const userId = req.user._id;

    const friendship = await Friend.findOne({
      _id: friendId,
      status: 'accepted',
      $or: [
        { requester: userId },
        { recipient: userId }
      ]
    });

    if (!friendship) {
      return res.status(404).json({ error: 'Friendship not found' });
    }

    await Friend.findByIdAndDelete(friendId);

    res.json({ success: true });
  } catch (error) {
    console.error('Unfriend error:', error);
    res.status(500).json({ error: error.message });
  }
};

