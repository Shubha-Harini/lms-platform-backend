import fs from 'fs';
import path from 'path';

const filePath = path.join('..', 'Course_data.txt');
let content = fs.readFileSync(filePath, 'utf-8');
const lines = content.split('\n');

for (let i = 0; i < lines.length; i++) {
  let line = lines[i];
  const trimmed = line.trim();

  // Fix missing "1. "
  if (trimmed.includes(' – ') &&
    !trimmed.match(/^\d+\./) &&
    !trimmed.startsWith('📘') &&
    !trimmed.startsWith('📗') &&
    !trimmed.startsWith('📙') &&
    !trimmed.startsWith('➤')) {

    // We want to preserve leading whitespace if any, and add "1. "
    lines[i] = line.replace(/^(\s*)/, '$11. ');
  }

  // Replace broken video URL EdoC1uB8H1o
  if (line.includes('EdoC1uB8H1o')) {
    lines[i] = line.replace('EdoC1uB8H1o', '-56x56UppqQ');
  }
}

fs.writeFileSync(filePath, lines.join('\n'), 'utf-8');
console.log('Fixed Course_data.txt');
