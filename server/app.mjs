import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {
  ValidationError,
  clearCompletedTasks,
  createDatabase,
  createTask,
  deleteTask,
  getStats,
  getTaskById,
  listTasks,
  updateTask,
} from './db.mjs';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;
    const MAX_BYTES = 1024 * 1024; // 1 MB

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BYTES) {
        reject(new ValidationError('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new ValidationError('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(res, staticDir, pathname) {
  if (!staticDir || !fs.existsSync(staticDir)) {
    return false;
  }

  const safeRelative = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  let targetPath = path.join(staticDir, safeRelative === '\\' || safeRelative === '/' ? 'index.html' : safeRelative);

  if (!targetPath.startsWith(path.resolve(staticDir))) {
    res.writeHead(403);
    res.end('Forbidden');
    return true;
  }

  if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
    // SPA fallback to index.html
    targetPath = path.join(staticDir, 'index.html');
    if (!fs.existsSync(targetPath)) return false;
  }

  const ext = path.extname(targetPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(targetPath).pipe(res);
  return true;
}

export function createApp({ db, staticDir = null }) {
  return async function requestHandler(req, res) {
    const url = new URL(req.url || '/', 'http://localhost');
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    // CORS headers for local dev flexibility
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      if (pathname === '/api/health' && method === 'GET') {
        sendJson(res, 200, { ok: true, timestamp: new Date().toISOString() });
        return;
      }

      if (pathname === '/api/stats' && method === 'GET') {
        sendJson(res, 200, getStats(db));
        return;
      }

      if (pathname === '/api/tasks' && method === 'GET') {
        const filters = {
          status: url.searchParams.get('status') || undefined,
          priority: url.searchParams.get('priority') || undefined,
          category: url.searchParams.get('category') || undefined,
          q: url.searchParams.get('q') || undefined,
          overdue: url.searchParams.get('overdue') || undefined,
          sort: url.searchParams.get('sort') || undefined,
        };
        sendJson(res, 200, { tasks: listTasks(db, filters) });
        return;
      }

      if (pathname === '/api/tasks' && method === 'POST') {
        const body = await readJsonBody(req);
        const created = createTask(db, body);
        sendJson(res, 201, { task: created });
        return;
      }

      if (pathname === '/api/tasks/bulk-clear-completed' && method === 'POST') {
        const removedCount = clearCompletedTasks(db);
        sendJson(res, 200, { removedCount });
        return;
      }

      const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
      if (taskMatch) {
        const taskId = decodeURIComponent(taskMatch[1]);

        if (method === 'GET') {
          const task = getTaskById(db, taskId);
          if (!task) {
            sendJson(res, 404, { error: 'Task not found' });
            return;
          }
          sendJson(res, 200, { task });
          return;
        }

        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = updateTask(db, taskId, body);
          if (!updated) {
            sendJson(res, 404, { error: 'Task not found' });
            return;
          }
          sendJson(res, 200, { task: updated });
          return;
        }

        if (method === 'DELETE') {
          const deleted = deleteTask(db, taskId);
          if (!deleted) {
            sendJson(res, 404, { error: 'Task not found' });
            return;
          }
          sendJson(res, 200, { deleted });
          return;
        }
      }

      if (pathname.startsWith('/api/')) {
        sendJson(res, 404, { error: `Unknown API route: ${method} ${pathname}` });
        return;
      }

      if (serveStatic(res, staticDir, pathname)) {
        return;
      }

      sendJson(res, 404, { error: 'Not found' });
    } catch (err) {
      if (err instanceof ValidationError) {
        sendJson(res, 400, { error: err.message });
        return;
      }
      console.error('Unhandled server error:', err);
      sendJson(res, 500, { error: 'Internal server error' });
    }
  };
}

export function startServer({ port = 3001, dbPath, staticDir, seed = true } = {}) {
  const db = createDatabase(dbPath, { seed });
  const handler = createApp({ db, staticDir });
  const server = http.createServer(handler);
  return new Promise((resolve) => {
    server.listen(port, () => {
      const address = server.address();
      resolve({
        server,
        db,
        port: typeof address === 'object' && address ? address.port : port,
      });
    });
  });
}
