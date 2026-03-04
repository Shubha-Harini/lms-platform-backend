import { pool } from '../../config/db.js';

export class VideosService {
  async getVideoById(videoId: string, userId: string) {
    const [rows]: any = await pool.query(
      `SELECT v.*, s.title as section_title, sub.id as subject_id, sub.title as subject_title 
       FROM videos v
       JOIN sections s ON v.section_id = s.id
       JOIN subjects sub ON s.subject_id = sub.id
       WHERE v.id = ?`,
      [videoId]
    );

    if (rows.length === 0) throw new Error('Video not found');
    const video = rows[0];

    // Get previous and next video IDs
    const [allVideos]: any = await pool.query(
      `SELECT v.id FROM videos v
         JOIN sections s ON v.section_id = s.id
         WHERE s.subject_id = ?
         ORDER BY s.order_index ASC, v.order_index ASC`,
      [video.subject_id]
    );

    const currentIndex = allVideos.findIndex((v: any) => v.id.toString() === videoId.toString());
    const prevVideoId = currentIndex > 0 ? allVideos[currentIndex - 1].id : null;
    const nextVideoId = currentIndex < allVideos.length - 1 ? allVideos[currentIndex + 1].id : null;

    // Check if locked
    let isLocked = false;
    if (prevVideoId) {
      const [progress]: any = await pool.query(
        'SELECT is_completed FROM video_progress WHERE user_id = ? AND video_id = ?',
        [userId, prevVideoId]
      );
      isLocked = progress.length === 0 || !progress[0].is_completed;
    }

    return {
      ...video,
      prevVideoId,
      nextVideoId,
      locked: isLocked,
      unlock_reason: isLocked ? 'Complete the previous video to unlock this one.' : null,
    };
  }
}
