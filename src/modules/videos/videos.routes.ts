import { Router } from 'express';
import { VideosController } from './videos.controller.js';
import { authMiddleware } from '../../middleware/authMiddleware.js';

const router = Router();
const videosController = new VideosController();

router.get('/:videoId', authMiddleware, videosController.getById);

export default router;
