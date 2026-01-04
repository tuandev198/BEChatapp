import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  getFriends,
  getPendingRequests,
  getSentRequests,
  unfriend
} from '../controllers/friendController.js';

const router = express.Router();

// Debug middleware
router.use((req, res, next) => {
  console.log(`[Friends Route] ${req.method} ${req.path}`, {
    body: req.body,
    params: req.params,
    query: req.query
  });
  next();
});

router.use(authenticate);

router.post('/', sendFriendRequest);
router.get('/', getFriends);
router.get('/pending', getPendingRequests);
router.get('/sent', getSentRequests);
router.post('/:requestId/accept', acceptFriendRequest);
router.post('/:requestId/reject', rejectFriendRequest);
router.delete('/:friendId', unfriend);

export default router;

