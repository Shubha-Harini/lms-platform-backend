import { pool } from './src/config/db.js';

async function main() {
  const [course]: any = await pool.query('SELECT * FROM subjects WHERE title LIKE "%MongoDB%"');
  if (!course.length) {
    console.log('No MongoDB course found');
    process.exit();
  }
  const courseId = course[0].id;
  const [sections]: any = await pool.query('SELECT * FROM sections WHERE subject_id = ? ORDER BY order_index', [courseId]);

  for (const s of sections) {
    console.log(`\nSection ${s.order_index}: ${s.title}`);
    const [videos]: any = await pool.query('SELECT * FROM videos WHERE section_id = ? ORDER BY order_index', [s.id]);
    for (const v of videos) {
      console.log(`  Video ${v.order_index}: ${v.title} - ${v.youtube_url}`);
    }
  }
  process.exit();
}
main();
