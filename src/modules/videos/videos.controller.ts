import { Request, Response } from 'express';
import { VideosService } from './videos.service.js';

const videosService = new VideosService();

export class VideosController {
  async getById(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const videoId = req.params.videoId as string;
      const video = await videosService.getVideoById(videoId, userId);
      res.json(video);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
