import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const filePath = path.join(__dirname, '..', '..', 'Course_data.txt');
let content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

for (let i = 0; i < lines.length - 1; i++) {
  let line = lines[i];
  let nextLine = lines[i + 1];
  const trimmed = line.trim();
  const nextTrimmed = nextLine.trim();

  // If next line is a youtube URL, and this line doesn't start with a number
  if (nextTrimmed.startsWith('http') && nextTrimmed.includes('youtube.com')) {
    if (!trimmed.match(/^\d+\./) && trimmed.length > 0) {
      lines[i] = line.replace(/^(\s*)/, '$11. ');
    }
  }

  // Replace broken video URL EdoC1uB8H1o
  if (line.includes('EdoC1uB8H1o')) {
    lines[i] = line.replace('EdoC1uB8H1o', '-56x56UppqQ');
  }
}

fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');
console.log('Fixed Course_data.txt completely');
