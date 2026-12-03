/**
 * Single-Process Unified Hostinger Standalone Entrypoint (.next/standalone/server.js).
 * Runs BOTH Next.js Standalone and NestJS Express inside ONE Node.js HTTP server
 * listening strictly on process.env.PORT — zero child processes, zero loopback TCP ports.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { PassThrough } = require('stream');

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
const standaloneDir = __dirname;

// Load environment files without overriding platform-injected process.env
const fileEnv = {
  ...loadEnvFile(path.join(standaloneDir, '..', '..', '.env')),
  ...loadEnvFile(path.join(standaloneDir, '..', '..', 'backend', '.env')),
  ...loadEnvFile(path.join(standaloneDir, '..', '..', 'frontend', '.env.local')),
  ...loadEnvFile(path.join(standaloneDir, '_backend', '.env')),
  ...loadEnvFile(path.join(standaloneDir, '.env')),
};
for (const [k, v] of Object.entries(fileEnv)) {
  if (process.env[k] === undefined || process.env[k] === '') {
    process.env[k] = v;
  }
}

process.env.NODE_ENV = 'production';
if (!process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL = '*';
}

function dispatchInMemory(expressHandler, apiPath) {
  return new Promise((resolve) => {
    const socket = new PassThrough();
    socket.remoteAddress = '127.0.0.1';
    const req = new http.IncomingMessage(socket);
    req.method = 'GET';
    req.url = `/api/v1${apiPath}`;
    req.headers = { host: '127.0.0.1', accept: 'application/json' };
    req.push(null);

    const res = new http.ServerResponse(req);
    const chunks = [];

    res.write = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      if (typeof encoding === 'function') encoding();
      else if (typeof cb === 'function') cb();
      return true;
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      }
      if (typeof encoding === 'function') encoding();
      else if (typeof cb === 'function') cb();
      res.writableEnded = true;
      res.emit('finish');
      if (res.statusCode >= 200 && res.statusCode < 300) {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
        } catch {
          resolve(null);
        }
      } else {
        resolve(null);
      }
      return res;
    };

    try {
      expressHandler(req, res);
    } catch {
      resolve(null);
    }
  });
}

let nestHandler = null;
let nestError = null;
let nextHandler = null;

async function initializeApps() {
  const requiredFilesPath = path.join(standaloneDir, '.next', 'required-server-files.json');
  const requiredFiles = JSON.parse(fs.readFileSync(requiredFilesPath, 'utf8'));
  const nextConfig = requiredFiles.config;

  process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(nextConfig);
  process.chdir(standaloneDir);

  const next = require('next');
  const nextApp = next({
    dev: false,
    dir: standaloneDir,
    conf: nextConfig,
    hostname: '0.0.0.0',
    port: PUBLIC_PORT,
  });

  const backendDirCandidates = [
    path.join(standaloneDir, '_backend'),
    path.join(standaloneDir, '..', '..', 'backend'),
  ];
  const backendDir = backendDirCandidates.find(
    (d) =>
      fs.existsSync(path.join(d, 'dist', 'src', 'main.js')) ||
      fs.existsSync(path.join(d, 'dist', 'main.js')),
  );

  const nestPromise = (async () => {
    if (!backendDir) {
      throw new Error('Compiled NestJS backend directory not found');
    }
    const backendMain = fs.existsSync(path.join(backendDir, 'dist', 'src', 'main.js'))
      ? path.join(backendDir, 'dist', 'src', 'main.js')
      : path.join(backendDir, 'dist', 'main.js');

    const prevCwd = process.cwd();
    try {
      process.chdir(backendDir);
      const { createNestExpressHandler } = require(backendMain);
      const { handler } = await createNestExpressHandler();
      nestHandler = handler;
      globalThis.__SUGANDHINI_DISPATCH = (apiPath) => dispatchInMemory(handler, apiPath);
      console.log('[Sugandhini] NestJS API initialized in-process.');
    } finally {
      process.chdir(prevCwd);
    }
  })().catch((err) => {
    nestError = err?.message || String(err);
    console.error('[Sugandhini] NestJS initialization failed:', err);
  });

  await Promise.all([
    nextApp.prepare().then(() => {
      nextHandler = nextApp.getRequestHandler();
      console.log('[Sugandhini] Next.js App initialized.');
    }),
    nestPromise,
  ]);
}

const readyPromise = initializeApps();

const server = http.createServer(async (req, res) => {
  await readyPromise;

  const urlPath = req.url || '/';
  if (urlPath === '/api/v1/health') {
    res.writeHead(nestHandler ? 200 : 500, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        ok: Boolean(nestHandler && nextHandler),
        backendReady: Boolean(nestHandler),
        frontendReady: Boolean(nextHandler),
        backendError: nestError,
      }),
    );
    return;
  }

  if (urlPath.startsWith('/api/') || urlPath === '/api' || urlPath.startsWith('/uploads/')) {
    if (!nestHandler) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          statusCode: 500,
          message: 'Backend API unavailable',
          detail: nestError || 'Database or environment configuration error',
        }),
      );
      return;
    }
    return nestHandler(req, res);
  }

  return nextHandler(req, res);
});

server.listen(PUBLIC_PORT, '0.0.0.0', () => {
  console.log(`[Sugandhini] Single-Process Server listening on http://0.0.0.0:${PUBLIC_PORT}`);
});
