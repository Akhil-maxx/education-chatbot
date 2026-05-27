import express from 'express';
import { 
  getUserChats, 
  createChatSession, 
  deleteChatSession, 
  getChatMessages, 
  submitMessage, 
  streamMessage,
  saveStreamedResponse 
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getUserChats);
router.post('/', protect, createChatSession);
router.delete('/:id', protect, deleteChatSession);
router.get('/:id', protect, getChatMessages);
router.post('/message', protect, submitMessage);
router.get('/message/stream', protect, streamMessage); // protect will check query token
router.post('/message/stream/save', protect, saveStreamedResponse);

export default router;
