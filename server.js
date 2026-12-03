/**
 * Root Entrypoint for Hostinger Node.js Web Apps.
 * Delegates to `.next/standalone/server.js` (which runs both NestJS API and Next.js Storefront).
 */
const path = require('path');
const fs = require('fs');

const candidates = [
  path.join(__dirname, '.next', 'standalone', 'server.js'),
  path.join(__dirname, 'frontend', '.next', 'standalone', 'server.js'),
];

const target = candidates.find((p) => fs.existsSync(p));
if (!target) {
  console.error('[Sugandhini] ERROR: .next/standalone/server.js not found. Run npm run build first.');
  process.exit(1);
}

require(target);
