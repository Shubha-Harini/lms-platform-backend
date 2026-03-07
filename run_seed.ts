import { seed } from './src/seed';

console.log('Running seed...');
seed().then(() => {
  console.log('Done!');
  process.exit(0);
}).catch((err) => {
  console.error('Error:', err);
  process.exit(1);
});
