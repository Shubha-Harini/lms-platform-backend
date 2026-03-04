import { Router } from 'express';
import { SubjectsController } from './subjects.controller.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';

const router = Router();
const subjectsController = new SubjectsController();

router.get('/', subjectsController.getAll);
router.get('/enrolled', authMiddleware, subjectsController.getEnrolled);
router.get('/:id', subjectsController.getById);
router.get('/:subjectId/enroll-status', authMiddleware, subjectsController.checkEnrollmentStatus);
router.post('/:subjectId/enroll', authMiddleware, subjectsController.enroll);
router.get('/:subjectId/tree', authMiddleware, subjectsController.getTree);

export default router;
