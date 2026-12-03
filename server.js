/**
 * Unified Production Entrypoint for Hostinger Node.js Web Apps (and single-port cloud hosts).
 * Runs NestJS Backend + Next.js Frontend internally and proxies `/api/*` and `/uploads/*`
 * to NestJS while routing all storefront & `/admin` requests to Next.js.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const result = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

const PUBLIC_PORT = Number(process.env.PORT || 3000);
const BACKEND_PORT = PUBLIC_PORT === 4000 ? 4010 : 4000;
const FRONTEND_PORT = PUBLIC_PORT === 3001 ? 3002 : 3001;

const rootFileEnv = loadEnvFile(path.join(__dirname, '.env'));
const backendFileEnv = loadEnvFile(path.join(__dirname, 'backend', '.env'));
const frontendFileEnv = loadEnvFile(path.join(__dirname, 'frontend', '.env.local'));

const backendEnv = {
  ...rootFileEnv,
  ...backendFileEnv,
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || 'production',
  PORT: String(BACKEND_PORT),
};

const frontendEnv = {
  ...rootFileEnv,
  ...frontendFileEnv,
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || 'production',
  PORT: String(FRONTEND_PORT),
  HOSTNAME: '127.0.0.1',
  INTERNAL_API_URL: `http://127.0.0.1:${BACKEND_PORT}/api/v1`,
};

const backendEntryCandidates = [
  path.join(__dirname, 'backend', 'dist', 'src', 'main.js'),
  path.join(__dirname, 'backend', 'dist', 'main.js'),
];
const backendEntry = backendEntryCandidates.find((p) => fs.existsSync(p));
if (!backendEntry) {
  console.error('[Sugandhini] ERROR: Compiled NestJS entry not found in backend/dist.');
  process.exit(1);
}

console.log(`[Sugandhini] Starting NestJS API (${backendEntry}) on 127.0.0.1:${BACKEND_PORT}...`);
const backendProc = spawn(
  process.execPath,
  [backendEntry],
  {
    cwd: path.join(__dirname, 'backend'),
    env: backendEnv,
    stdio: 'inherit',
  },
);

const standaloneCandidates = [
  path.join(__dirname, '.next', 'standalone', 'server.js'),
  path.join(__dirname, 'frontend', '.next', 'standalone', 'server.js'),
];
const standaloneEntry = standaloneCandidates.find((p) => fs.existsSync(p));
const nextBin = path.join(__dirname, 'frontend', 'node_modules', 'next', 'dist', 'bin', 'next');

let frontendProc;
if (standaloneEntry) {
  console.log(`[Sugandhini] Starting Next.js Standalone (${standaloneEntry}) on 127.0.0.1:${FRONTEND_PORT}...`);
  frontendProc = spawn(process.execPath, [standaloneEntry], {
    cwd: path.dirname(standaloneEntry),
    env: frontendEnv,
    stdio: 'inherit',
  });
} else {
  console.log(`[Sugandhini] Starting Next.js Storefront on 127.0.0.1:${FRONTEND_PORT}...`);
  frontendProc = spawn(
    process.execPath,
    [nextBin, 'start', '-p', String(FRONTEND_PORT), '-H', '127.0.0.1'],
    {
      cwd: path.join(__dirname, 'frontend'),
      env: frontendEnv,
      stdio: 'inherit',
    },
  );
}

function proxyRequest(req, res, targetPort) {
  const options = {
    hostname: '127.0.0.1',
    port: targetPort,
    path: req.url,
    method: req.method,
    headers: {
      ...req.headers,
      host: req.headers.host || `127.0.0.1:${PUBLIC_PORT}`,
      'x-forwarded-host': req.headers.host || '',
      'x-forwarded-proto': req.headers['x-forwarded-proto'] || 'https',
    },
  };

  const proxyReq = http.request(options, (proxyRes) => {
    res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
    proxyRes.pipe(res, { end: true });
  });

  proxyReq.on('error', (err) => {
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          statusCode: 503,
          message: 'Service warming up, please retry in a moment.',
          detail: err.code || err.message,
        }),
      );
    }
  });

  req.pipe(proxyReq, { end: true });
}

const server = http.createServer((req, res) => {
  const urlPath = req.url || '/';
  if (urlPath.startsWith('/api/') || urlPath === '/api' || urlPath.startsWith('/uploads/')) {
    return proxyRequest(req, res, BACKEND_PORT);
  }
  return proxyRequest(req, res, FRONTEND_PORT);
});

server.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`[Sugandhini] Unified Server listening on http://0.0.0.0:${PUBLIC_PORT}`);
});

function shutdown(signal) {
  console.log(`[Sugandhini] Received ${signal}, shutting down...`);
  server.close(() => process.exit(0));
  backendProc.kill('SIGTERM');
  frontendProc.kill('SIGTERM');
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
backendProc.on('exit', (code) => {
  console.error(`[Sugandhini] Backend exited with code ${code}`);
});
frontendProc.on('exit', (code) => {
  console.error(`[Sugandhini] Frontend exited with code ${code}`);
});
