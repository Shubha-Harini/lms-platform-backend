import { pool } from '../../config/db.js';

export class ProgressService {
  async getVideoProgress(userId: string, videoId: string) {
    const [rows]: any = await pool.query(
      'SELECT last_position_seconds, is_completed FROM video_progress WHERE user_id = ? AND video_id = ?',
      [userId, videoId]
    );

    if (rows.length === 0) {
      return { last_position_seconds: 0, is_completed: false };
    }
    return rows[0];
  }

  async updateVideoProgress(userId: string, videoId: string, lastPosition: number, isCompleted?: boolean) {
    const completedAt = isCompleted ? new Date() : null;

    await pool.query(
      `INSERT INTO video_progress (user_id, video_id, last_position_seconds, is_completed, completed_at) 
       VALUES (?, ?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE 
       last_position_seconds = ?, 
       is_completed = IF(is_completed = TRUE, TRUE, ?),
       completed_at = IF(is_completed = TRUE, completed_at, ?)`,
      [userId, videoId, lastPosition, !!isCompleted, completedAt, lastPosition, !!isCompleted, completedAt]
    );

    return { success: true };
  }

  async getSubjectProgress(userId: string, subjectId: string) {
    const [totalVideos]: any = await pool.query(
      `SELECT COUNT(*) as total FROM videos v 
       JOIN sections s ON v.section_id = s.id 
       WHERE s.subject_id = ?`,
      [subjectId]
    );

    const [completedVideos]: any = await pool.query(
      `SELECT COUNT(*) as completed FROM video_progress vp 
       JOIN videos v ON vp.video_id = v.id 
       JOIN sections s ON v.section_id = s.id 
       WHERE vp.user_id = ? AND s.subject_id = ? AND vp.is_completed = TRUE`,
      [userId, subjectId]
    );

    const total = totalVideos[0].total;
    const completed = completedVideos[0].completed;
    const percent = total > 0 ? (completed / total) * 100 : 0;

    return {
      total_videos: total,
      completed_videos: completed,
      percent_complete: percent,
    };
  }
}
