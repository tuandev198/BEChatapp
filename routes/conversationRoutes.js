import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  createPrivateConversation,
  createGroupConversation,
  getConversations,
  getConversationById,
  updateConversationAvatar
} from '../controllers/conversationController.js';

const router = express.Router();

router.use(authenticate);

router.post('/private', createPrivateConversation);
router.post('/group', createGroupConversation);
router.get('/', getConversations);
router.get('/:id', getConversationById);
router.put('/:id/avatar', updateConversationAvatar);

export default router;

