import { Request, Response } from 'express';
import { SubjectsService } from './subjects.service.js';

const subjectsService = new SubjectsService();

export class SubjectsController {
  async getAll(req: Request, res: Response) {
    try {
      const subjects = await subjectsService.getAllSubjects();
      res.json(subjects);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const subject = await subjectsService.getSubjectById(req.params.id as string);
      res.json(subject);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async getTree(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const subjectId = req.params.subjectId as string;
      const tree = await subjectsService.getSubjectTree(subjectId, userId);
      res.json(tree);
    } catch (error: any) {
      if (error.message === 'Not enrolled in this subject') {
        res.status(403).json({ message: error.message });
      } else {
        res.status(500).json({ message: error.message });
      }
    }
  }

  async enroll(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const subjectId = req.params.subjectId as string;
      const result = await subjectsService.enrollUser(subjectId, userId);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async getEnrolled(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const subjects = await subjectsService.getEnrolledSubjects(userId);
      res.json(subjects);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  async checkEnrollmentStatus(req: Request, res: Response) {
    try {
      const userId = (req as any).user.userId;
      const subjectId = req.params.subjectId as string;
      const isEnrolled = await subjectsService.checkEnrollment(subjectId, userId);
      res.json({ isEnrolled });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
