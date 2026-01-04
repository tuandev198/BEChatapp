import mongoose from 'mongoose';

const friendSchema = new mongoose.Schema({
  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'rejected', 'blocked'],
    default: 'pending',
    index: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure unique friend relationships
friendSchema.index({ requester: 1, recipient: 1 }, { unique: true });

// Prevent self-friending
friendSchema.pre('save', function(next) {
  if (this.requester && this.recipient && 
      this.requester.toString() === this.recipient.toString()) {
    return next(new Error('Cannot send friend request to yourself'));
  }
  this.updatedAt = new Date();
  next();
});

const Friend = mongoose.model('Friend', friendSchema);

export default Friend;

