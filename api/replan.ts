import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHostedApp } from '../backend/app.js';

const app = createHostedApp();

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://replan.internal');
  const rewrittenPath = url.searchParams.get('__replan_api_path');
  url.searchParams.delete('__replan_api_path');
  if (url.pathname === '/api/replan' && rewrittenPath && !/[?#\\\u0000-\u001f]/.test(rewrittenPath)) {
    url.pathname = '/api/' + rewrittenPath;
  }
  req.url = url.pathname + url.search;
  app(req, res);
}
