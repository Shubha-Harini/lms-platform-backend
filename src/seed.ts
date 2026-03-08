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
    console.log("Seeding/Updating course data...");

    const prices = [2999, 1999, 1599, 3599, 1599, 2599, 4299, 3299];
    let subjectCount = 0;
    let pendingVideoTitle = '';

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (!trimmedLine) continue;

      // 1. Process pending video from multiline URLs FIRST
      if (pendingVideoTitle && trimmedLine.startsWith('http')) {
        videoIndex++;
        await connection.query(
          `INSERT INTO videos (section_id, title, description, youtube_url, order_index) VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE title = VALUES(title), youtube_url = VALUES(youtube_url), description = VALUES(description)`,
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

        let thumbUrl = '/Web-Development.jpg'; // Default local
        let price = prices[subjectCount % prices.length];
        subjectCount++;

        let description = `Master ${title} with this comprehensive course.`;
        let longDesc = `${title} is one of the most in-demand skills in the tech industry today. This course takes you from zero to expert, covering all essential concepts through hands-on projects, real-world examples, and step-by-step tutorials. Unlock your potential and start your career as a professional developer today.`;

        if (title.toLowerCase().includes('python')) {
          thumbUrl = '/python-programming.jpg';
        } else if (title.toLowerCase().includes('react')) {
          thumbUrl = '/React-Js.webp';
        } else if (title.toLowerCase().includes('web development')) {
          thumbUrl = '/Web-Development.jpg';
        } else if (title.toLowerCase().includes('node') || title.toLowerCase().includes('backend')) {
          thumbUrl = '/Node-js.jpg';
        } else if (title.toLowerCase().includes('mongodb') || title.toLowerCase().includes('mongo')) {
          thumbUrl = '/Mongo-DB.jpg';
        } else if (title.toLowerCase().includes('ui/ux') || title.toLowerCase().includes('design')) {
          thumbUrl = '/UI-UX.jpg';
        } else if (title.toLowerCase().includes('git')) {
          thumbUrl = '/Git-github.webp';
        } else if (title.toLowerCase().includes('data structure') || title.toLowerCase().includes('algo')) {
          thumbUrl = '/Data-structures-algorithm.jpg';
        }

        const [result]: any = await connection.query(
          `INSERT INTO subjects (title, slug, description, long_description, thumbnail_url, price, is_published) 
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE 
           title = VALUES(title),
           description = VALUES(description),
           long_description = VALUES(long_description),
           thumbnail_url = VALUES(thumbnail_url),
           price = VALUES(price)`,
          [title, slug, description, longDesc, thumbUrl, price, true]
        );

        if (result.insertId) {
          currentSubjectId = result.insertId;
        } else {
          const [rows]: any = await connection.query('SELECT id FROM subjects WHERE slug = ?', [slug]);
          currentSubjectId = rows[0].id;
        }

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
            `INSERT INTO sections (subject_id, title, order_index) VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE title = VALUES(title)`,
            [currentSubjectId, title, sectionIndex]
          );

          if (result.insertId) {
            currentSectionId = result.insertId;
          } else {
            const [rows]: any = await connection.query(
              'SELECT id FROM sections WHERE subject_id = ? AND order_index = ?',
              [currentSubjectId, sectionIndex]
            );
            currentSectionId = rows[0].id;
          }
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
              `INSERT INTO videos (section_id, title, description, youtube_url, order_index) VALUES (?, ?, ?, ?, ?)
               ON DUPLICATE KEY UPDATE title = VALUES(title), youtube_url = VALUES(youtube_url), description = VALUES(description)`,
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
