const { spawnSync } = require('node:child_process');
const path = require('node:path');

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const result = spawnSync(npm, ['run', 'build'], {
  cwd: path.resolve(__dirname, '..'),
  stdio: 'inherit',
  shell: process.platform === 'win32'
});

if (result.error) {
  console.error('Frontend production build could not start:', result.error.message);
  process.exit(1);
}
if (result.status !== 0) {
  console.error(`Frontend production build failed with exit code ${result.status}.`);
  process.exit(result.status || 1);
}
console.log('Frontend production build smoke check passed.');