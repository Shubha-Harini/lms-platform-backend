import fs from 'fs';
import path from 'path';
import { pool } from './config/db.js';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function seed() {
  const filePath = path.join(__dirname, '..', '..', '..', 'Course_data.txt');
  if (!fs.existsSync(filePath)) {
    console.error('Course_data.txt not found at:', filePath);
    return;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  let currentSubjectId: number | null = null;
  let currentSectionId: number | null = null;
  let sectionIndex = 0;
  let videoIndex = 0;

  const connection = await pool.getConnection();

  try {
    // CRITICAL FIX: Clear completely before seeding to prevent mis-mapped existing data!
    console.log("Clearing existing course data...");
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    await connection.query('TRUNCATE TABLE video_progress');
    await connection.query('TRUNCATE TABLE enrollments');
    await connection.query('TRUNCATE TABLE videos');
    await connection.query('TRUNCATE TABLE sections');
    await connection.query('TRUNCATE TABLE subjects');
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    console.log("Database cleared! Proceeding with fresh seed.");

    let pendingVideoTitle = '';

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;

      // 1. Process pending video from multiline URLs FIRST
      if (pendingVideoTitle && trimmedLine.startsWith('http')) {
        videoIndex++;
        await connection.query(
          'INSERT INTO videos (section_id, title, description, youtube_url, order_index) VALUES (?, ?, ?, ?, ?)',
          [currentSectionId, pendingVideoTitle, `Welcome to ${pendingVideoTitle}`, trimmedLine, videoIndex]
        );
        pendingVideoTitle = '';
        continue; // Move to next line
      }

      // 2. Identify a New Course Profile
      if (trimmedLine.includes('📘 Course') || trimmedLine.includes('📗 Course') || trimmedLine.includes('📙 Course')) {
        // Example: "📘 Course 4: Node.js & Express (Backend Development – Beginner to Intermediate)"
        let titleBlock = trimmedLine.split(': ');
        // Get everything after "Course X: "
        const title = titleBlock.slice(1).join(': ').trim();
        const slug = title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

        const [result]: any = await connection.query(
          'INSERT INTO subjects (title, slug, description, is_published) VALUES (?, ?, ?, ?)',
          [title, slug, `Learn ${title} from scratch.`, true]
        );
        currentSubjectId = result.insertId;

        // Reset section counters! IMPORTANT!
        sectionIndex = 0;
        currentSectionId = null;
        console.log(`Seeding subject: ${title}`);
      }

      // 3. Identify a New Section Profile
      else if (trimmedLine.includes('➤ Section')) {
        let titleBlock = trimmedLine.split(': ');
        const title = titleBlock.slice(1).join(': ').trim();
        sectionIndex++;

        if (currentSubjectId) {
          const [result]: any = await connection.query(
            'INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)',
            [currentSubjectId, title, sectionIndex]
          );
          currentSectionId = result.insertId;
          videoIndex = 0; // Reset videos for this section
        }
      }

      // 4. Identify a Video
      else if (trimmedLine.match(/^\d+\./)) {
        if (currentSectionId) {
          const parts = trimmedLine.split('–');
          const title = parts[0].replace(/^\d+\./, '').trim();
          let url = parts.length > 1 ? parts.slice(1).join('–').trim() : '';

          if (url.startsWith('http')) {
            videoIndex++;
            await connection.query(
              'INSERT INTO videos (section_id, title, description, youtube_url, order_index) VALUES (?, ?, ?, ?, ?)',
              [currentSectionId, title, `Welcome to ${title}`, url, videoIndex]
            );
          } else {
            // Let it wait for the next loop line to pull the http
            pendingVideoTitle = title;
          }
        }
      }
    }

    console.log('Fresh seeding completed successfully!');
  } catch (error) {
    console.error('Seeding failed:', error);
  } finally {
    connection.release();
  }
}

export { seed };
