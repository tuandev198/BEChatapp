import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getMessages,
  createMessage,
  markMessageAsSeen
} from '../controllers/messageController.js';

const router = express.Router();

router.use(authenticate);

router.get('/:conversationId', getMessages);
router.post('/', createMessage);
router.post('/:messageId/seen', markMessageAsSeen);

export default router;

