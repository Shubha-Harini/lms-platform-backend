import { Router } from 'express';
import { ProgressController } from './progress.controller.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';

const router = Router();
const progressController = new ProgressController();

router.get('/videos/:videoId', authMiddleware, progressController.getByVideo);
router.post('/videos/:videoId', authMiddleware, progressController.updateByVideo);
router.get('/subjects/:subjectId', authMiddleware, progressController.getBySubject);

export default router;
