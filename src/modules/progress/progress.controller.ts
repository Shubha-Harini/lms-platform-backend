import { Request, Response } from 'express';
import { ProgressService } from './progress.service.js';

const progressService = new ProgressService();

export class ProgressController {
  async getByVideo(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const videoId = req.params.videoId as string;
      const progress = await progressService.getVideoProgress(userId, videoId);
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async updateByVideo(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const videoId = req.params.videoId as string;
      const { last_position_seconds, is_completed } = req.body;
      const result = await progressService.updateVideoProgress(userId, videoId, last_position_seconds, is_completed);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async getBySubject(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const subjectId = req.params.subjectId as string;
      const progress = await progressService.getSubjectProgress(userId, subjectId);
      res.json(progress);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
