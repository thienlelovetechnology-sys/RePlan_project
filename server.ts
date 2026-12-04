import path from 'node:path';
import express from 'express';
import 'dotenv/config';
import app, { restoreLocalSnapshot } from './backend/app';

async function start() {
  if (process.env.REPLAN_LOCAL_SNAPSHOT) restoreLocalSnapshot(process.env.REPLAN_LOCAL_SNAPSHOT);
  if (process.env.NODE_ENV === 'production' || process.argv.includes('--production')) {
    const root = path.resolve('dist');
    app.use(express.static(root, { index: 'index.html' }));
    app.get('*', (_req, res) => { res.sendFile(path.join(root, 'index.html')); });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  }
  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => console.log(`RePlan AI Server running on http://0.0.0.0:${port}`));
}

void start();
