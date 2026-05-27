import express from 'express';
import { getTeachers, createTeacher, updateTeacher, deleteTeacher } from '../controllers/teacherController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getTeachers);
router.post('/', protect, adminOnly, createTeacher);
router.put('/:id', protect, adminOnly, updateTeacher);
router.delete('/:id', protect, adminOnly, deleteTeacher);

export default router;
