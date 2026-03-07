import { pool } from '../../config/db.js';

export class SubjectsService {
  async getAllSubjects() {
    const [rows]: any = await pool.query(`
      SELECT s.*, 
             (SELECT COUNT(*) FROM videos v JOIN sections sec ON v.section_id = sec.id WHERE sec.subject_id = s.id) as total_lessons
      FROM subjects s 
      WHERE is_published = TRUE
    `);
    return rows;
  }

  async getSubjectById(id: string) {
    const [rows]: any = await pool.query(`
      SELECT s.*, 
             (SELECT COUNT(*) FROM videos v JOIN sections sec ON v.section_id = sec.id WHERE sec.subject_id = s.id) as total_lessons
      FROM subjects s 
      WHERE s.id = ?
    `, [id]);
    return rows[0];
  }

  async getSubjectTree(subjectId: string, userId: string) {
    // Check if enrolled
    const [enrollment]: any = await pool.query(
      'SELECT id FROM enrollments WHERE subject_id = ? AND user_id = ?',
      [subjectId, userId]
    );

    if (enrollment.length === 0) {
      throw new Error('Not enrolled in this subject');
    }

    // Get sections
    const [sections]: any = await pool.query(
      'SELECT id, title, order_index FROM sections WHERE subject_id = ? ORDER BY order_index ASC',
      [subjectId]
    );

    // Get videos for each section and check completion/lock status
    for (const section of sections) {
      const [videos]: any = await pool.query(
        `SELECT v.id, v.title, v.order_index, 
                IF(vp.is_completed IS NULL, FALSE, vp.is_completed) as is_completed
         FROM videos v
         LEFT JOIN video_progress vp ON v.id = vp.video_id AND vp.user_id = ?
         WHERE v.section_id = ?
         ORDER BY v.order_index ASC`,
        [userId, section.id]
      );
      section.videos = videos;
    }

    // Determine lock status (very simple: first video unlocked, next one unlocked if previous is completed)
    let prevCompleted = true;
    for (const section of sections) {
      for (const video of section.videos) {
        video.locked = !prevCompleted;
        prevCompleted = video.is_completed;
      }
    }

    return sections;
  }

  async enrollUser(subjectId: string, userId: string) {
    const [result]: any = await pool.query(
      'INSERT IGNORE INTO enrollments (subject_id, user_id) VALUES (?, ?)',
      [subjectId, userId]
    );
    return { success: true };
  }

  async getEnrolledSubjects(userId: string) {
    const [rows]: any = await pool.query(
      `SELECT s.*,
              (SELECT COUNT(*) FROM videos v2 JOIN sections sec2 ON v2.section_id = sec2.id WHERE sec2.subject_id = s.id) as total_videos,
              (SELECT COUNT(*) FROM video_progress vp JOIN videos v3 ON vp.video_id = v3.id JOIN sections sec3 ON v3.section_id = sec3.id WHERE sec3.subject_id = s.id AND vp.user_id = ? AND vp.is_completed = TRUE) as completed_videos
       FROM subjects s 
       JOIN enrollments e ON s.id = e.subject_id 
       WHERE e.user_id = ? AND s.is_published = TRUE`,
      [userId, userId]
    );
    return rows;
  }

  async checkEnrollment(subjectId: string, userId: string) {
    const [rows]: any = await pool.query(
      'SELECT id FROM enrollments WHERE subject_id = ? AND user_id = ?',
      [subjectId, userId]
    );
    return rows.length > 0;
  }
}

