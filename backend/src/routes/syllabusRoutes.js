import express from 'express';
import { uploadSyllabus, getSyllabusList, deleteSyllabusEntry } from '../controllers/syllabusController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/upload', protect, adminOnly, upload.single('file'), uploadSyllabus);
router.get('/', protect, getSyllabusList);
router.delete('/:id', protect, adminOnly, deleteSyllabusEntry);

export default router;
