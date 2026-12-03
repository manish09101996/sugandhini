/**
 * Post-build helper for Hostinger Node.js deployment:
 * 1. Copies Next.js static chunks & public assets into `frontend/.next/standalone`.
 * 2. Mirrors `frontend/.next` to root `.next` so `.next/standalone/server.js` is present at root.
 */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const frontendNext = path.join(rootDir, 'frontend', '.next');
const standaloneDir = path.join(frontendNext, 'standalone');
const rootNext = path.join(rootDir, '.next');

if (!fs.existsSync(path.join(standaloneDir, 'server.js'))) {
  console.error('ERROR: frontend/.next/standalone/server.js not found. Ensure output: "standalone" is set.');
  process.exit(1);
}

// Copy .next/static into standalone/.next/static
const staticSrc = path.join(frontendNext, 'static');
const staticDest = path.join(standaloneDir, '.next', 'static');
if (fs.existsSync(staticSrc)) {
  fs.rmSync(staticDest, { recursive: true, force: true });
  fs.cpSync(staticSrc, staticDest, { recursive: true });
}

// Copy frontend/public into standalone/public
const publicSrc = path.join(rootDir, 'frontend', 'public');
const publicDest = path.join(standaloneDir, 'public');
if (fs.existsSync(publicSrc)) {
  fs.rmSync(publicDest, { recursive: true, force: true });
  fs.cpSync(publicSrc, publicDest, { recursive: true });
}

// Mirror frontend/.next -> root .next
fs.rmSync(rootNext, { recursive: true, force: true });
fs.cpSync(frontendNext, rootNext, { recursive: true });

console.log('Prepared root .next and .next/standalone/server.js successfully.');
