/**
 * Post-build helper for Hostinger Node.js deployment:
 * 1. Copies Next.js static chunks & public assets into `frontend/.next/standalone`.
 * 2. Installs unified `standalone-entry.js` as `server.js` (keeping `next-server.js`).
 * 3. Mirrors `frontend/.next` -> root `.next` first (fast), then copies compiled NestJS `_backend` once into `.next/standalone/_backend`.
 */
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const frontendNext = path.join(rootDir, 'frontend', '.next');
const standaloneDir = path.join(frontendNext, 'standalone');
const rootNext = path.join(rootDir, '.next');
const rootStandalone = path.join(rootNext, 'standalone');
const backendSrc = path.join(rootDir, 'backend');

const standaloneServer = path.join(standaloneDir, 'server.js');
const nextServer = path.join(standaloneDir, 'next-server.js');

if (!fs.existsSync(standaloneServer)) {
  console.error('ERROR: frontend/.next/standalone/server.js not found. Ensure output: "standalone" is set.');
  process.exit(1);
}

// Preserve original Next.js standalone server as next-server.js
const currentContent = fs.readFileSync(standaloneServer, 'utf8');
if (currentContent.includes('startServer') || !fs.existsSync(nextServer)) {
  fs.copyFileSync(standaloneServer, nextServer);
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

// Replace standalone/server.js with unified single-process entrypoint
fs.copyFileSync(path.join(__dirname, 'standalone-entry.js'), standaloneServer);

// Remove any stale _backend inside frontend/.next/standalone before mirroring
fs.rmSync(path.join(standaloneDir, '_backend'), { recursive: true, force: true });

// Mirror frontend/.next -> root .next
fs.rmSync(rootNext, { recursive: true, force: true });
fs.cpSync(frontendNext, rootNext, { recursive: true });

// Copy compiled NestJS backend runtime once into root .next/standalone/_backend
const backendDest = path.join(rootStandalone, '_backend');
fs.mkdirSync(backendDest, { recursive: true });
fs.cpSync(path.join(backendSrc, 'dist'), path.join(backendDest, 'dist'), { recursive: true });
fs.cpSync(path.join(backendSrc, 'package.json'), path.join(backendDest, 'package.json'));
if (fs.existsSync(path.join(backendSrc, 'prisma'))) {
  fs.cpSync(path.join(backendSrc, 'prisma'), path.join(backendDest, 'prisma'), { recursive: true });
}

const devOnlyTopDirs = new Set([
  'typescript',
  'jest',
  'ts-jest',
  'ts-node',
  'supertest',
  'prisma',
  '@types',
  '@jest',
  '@electric-sql',
  'eslint',
  'prettier',
  '.cache',
]);
const devOnlyNestSubDirs = new Set(['cli', 'schematics', 'testing']);

const nmSrc = path.join(backendSrc, 'node_modules');
const nmDest = path.join(backendDest, 'node_modules');
fs.cpSync(nmSrc, nmDest, {
  recursive: true,
  filter: (src) => {
    const rel = path.relative(nmSrc, src);
    if (!rel) return true;
    const parts = rel.split(path.sep);
    if (devOnlyTopDirs.has(parts[0])) return false;
    if (parts[0] === '@nestjs' && parts.length > 1 && devOnlyNestSubDirs.has(parts[1])) {
      return false;
    }
    return true;
  },
});

// Copy root .env (if Hostinger wrote one during build) or persist build-time runtime env vars into _backend/.env
const rootEnvFile = path.join(rootDir, '.env');
const backendEnvDest = path.join(backendDest, '.env');
const standaloneEnvDest = path.join(rootStandalone, '.env');
if (fs.existsSync(rootEnvFile)) {
  fs.copyFileSync(rootEnvFile, backendEnvDest);
  fs.copyFileSync(rootEnvFile, standaloneEnvDest);
} else {
  const runtimeKeys = [
    'DATABASE_URL',
    'DIRECT_URL',
    'JWT_ACCESS_SECRET',
    'JWT_REFRESH_SECRET',
    'FRONTEND_URL',
    'RAZORPAY_KEY_ID',
    'RAZORPAY_KEY_SECRET',
    'RAZORPAY_WEBHOOK_SECRET',
    'CLOUDINARY_CLOUD_NAME',
    'CLOUDINARY_API_KEY',
    'CLOUDINARY_API_SECRET',
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS',
    'SMTP_FROM',
  ];
  const lines = [];
  for (const key of runtimeKeys) {
    if (process.env[key]) {
      lines.push(`${key}=${JSON.stringify(process.env[key])}`);
    }
  }
  if (lines.length > 0) {
    fs.writeFileSync(backendEnvDest, lines.join('\n') + '\n', 'utf8');
    fs.writeFileSync(standaloneEnvDest, lines.join('\n') + '\n', 'utf8');
  }
}

console.log('Prepared root .next with unified single-process server + NestJS _backend successfully.');
