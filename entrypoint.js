// Ensure Next.js image cache directory exists at runtime, then start the server.
const fs = require('fs');
const path = require('path');

const cacheDir = path.join(__dirname, '.next', 'cache', 'images');

try {
  fs.mkdirSync(cacheDir, { recursive: true });
} catch (err) {
  // Log but do not crash; Next.js will retry or recreate if possible.
  console.error('Failed to ensure cache dir:', cacheDir, err);
}

require('./server.js');

const { startClientBrandScheduler } = require('./runtime/client-brand-scheduler.js');
startClientBrandScheduler(async () => {
  const port = process.env.PORT || '3000';
  const response = await fetch(`http://127.0.0.1:${port}/api/public/client-brands`, {
    signal: AbortSignal.timeout(120_000),
    cache: 'no-store'
  });
  if (!response.ok) throw new Error('Client brand refresh request failed');
  await response.arrayBuffer();
});
