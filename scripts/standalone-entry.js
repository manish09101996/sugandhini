/**
 * Unified Hostinger Standalone Entrypoint (.next/standalone/server.js).
 * Runs NestJS Backend (_backend/dist/src/main.js) + Next.js Standalone (./next-server.js)
 * on internal ports and proxies /api/* and /uploads/* to NestJS on process.env.PORT.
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

const rootEnv = {
  ...loadEnvFile(path.join(__dirname, '..', '..', '.env')),
  ...loadEnvFile(path.join(__dirname, '..', '..', 'backend', '.env')),
  ...loadEnvFile(path.join(__dirname, '.env')),
};

const backendDirCandidates = [
  path.join(__dirname, '_backend'),
  path.join(__dirname, '..', '..', 'backend'),
];
const backendDir = backendDirCandidates.find((d) =>
  fs.existsSync(path.join(d, 'dist', 'src', 'main.js')) ||
  fs.existsSync(path.join(d, 'dist', 'main.js')),
);

if (!backendDir) {
  console.error('[Sugandhini] ERROR: Compiled NestJS backend directory not found.');
  process.exit(1);
}

const backendEntry = fs.existsSync(path.join(backendDir, 'dist', 'src', 'main.js'))
  ? path.join(backendDir, 'dist', 'src', 'main.js')
  : path.join(backendDir, 'dist', 'main.js');

const backendEnv = {
  ...rootEnv,
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || 'production',
  PORT: String(BACKEND_PORT),
  FRONTEND_URL: process.env.FRONTEND_URL || rootEnv.FRONTEND_URL || '*',
};

const frontendEnv = {
  ...rootEnv,
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || 'production',
  PORT: String(FRONTEND_PORT),
  HOSTNAME: '127.0.0.1',
  INTERNAL_API_URL: `http://127.0.0.1:${BACKEND_PORT}/api/v1`,
};

console.log(`[Sugandhini] Starting NestJS API (${backendEntry}) on 127.0.0.1:${BACKEND_PORT}...`);
const backendProc = spawn(process.execPath, [backendEntry], {
  cwd: backendDir,
  env: backendEnv,
  stdio: 'inherit',
});

const nextServerPath = path.join(__dirname, 'next-server.js');
console.log(`[Sugandhini] Starting Next.js Standalone (${nextServerPath}) on 127.0.0.1:${FRONTEND_PORT}...`);
const frontendProc = spawn(process.execPath, [nextServerPath], {
  cwd: __dirname,
  env: frontendEnv,
  stdio: 'inherit',
});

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
  console.log(`[Sugandhini] Unified Hostinger Server listening on http://0.0.0.0:${PUBLIC_PORT}`);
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
