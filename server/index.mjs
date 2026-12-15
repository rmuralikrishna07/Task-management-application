import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './app.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 3001);
const dbPath = process.env.TASKFLOW_DB_PATH || path.join(rootDir, 'data', 'taskflow.db');
const staticDir = path.join(rootDir, 'dist');

startServer({ port, dbPath, staticDir }).then(({ port: boundPort }) => {
  console.log(`TaskFlow API & server listening at http://localhost:${boundPort}`);
});
