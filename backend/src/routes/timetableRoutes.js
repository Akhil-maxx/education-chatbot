import express from 'express';
import { uploadTimetable, getTimetableByGrade, getAllTimetables, deleteTimetable } from '../controllers/timetableController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post('/upload', protect, adminOnly, upload.single('file'), uploadTimetable);
router.get('/', protect, getAllTimetables);
router.get('/:grade', protect, getTimetableByGrade);
router.delete('/:id', protect, adminOnly, deleteTimetable);

export default router;
