
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(root, 'public');
const port = Number(process.env.PORT || 3000);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

const apiRoutes = {
  '/api/submit-request': './api/submit-request.js',
  '/api/submit-request.js': './api/submit-request.js',

  '/api/create-upload': './api/create-upload.js',
  '/api/create-upload.js': './api/create-upload.js',

  '/api/track-order': './api/track-order.js',
'/api/order-history': './api/order-history.js',
'/api/create-download': './api/create-download.js',
};

const server = http.createServer(async (req, res) => {
  let pathname;

  try {
    pathname = decodeURIComponent(
      new URL(req.url || '/', 'http://localhost').pathname
    );
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  if (pathname.startsWith('/api/')) {
    await handleApi(req, res, pathname);
    return;
  }

  const requestedPath = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.resolve(publicDir, `.${requestedPath}`);

  if (!filePath.startsWith(publicDir + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  try {
    const content = await fs.readFile(filePath);

    res.writeHead(200, {
      'Content-Type':
        mimeTypes[path.extname(filePath)] ||
        'application/octet-stream',
    });

    res.end(content);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

async function handleApi(req, res, pathname) {
  const apiFile = apiRoutes[pathname];

  if (!apiFile) {
    res.writeHead(404, {
      'Content-Type': 'application/json; charset=utf-8',
    });
    res.end(JSON.stringify({ error: 'Endpoint tidak ditemukan.' }));
    return;
  }

  let parsedBody = {};

  if (req.method === 'POST') {
    let body = '';

    for await (const chunk of req) {
      body += chunk;
    }

    try {
      parsedBody = body ? JSON.parse(body) : {};
    } catch {
      res.writeHead(400, {
        'Content-Type': 'application/json; charset=utf-8',
      });
      res.end(JSON.stringify({ error: 'Format JSON tidak valid.' }));
      return;
    }
  }

  try {
    const { default: handler } = await import(apiFile);

const adapter = {
  method: req.method,
  headers: req.headers,
  body: parsedBody,
};

    await handler(adapter, {
      status(code) {
        adapter.statusCode = code;
        return this;
      },
      json(payload) {
        res.writeHead(adapter.statusCode || 200, {
          'Content-Type': 'application/json; charset=utf-8',
        });
        res.end(JSON.stringify(payload));
      },
    });
  } catch (error) {
    console.error(error);

    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'application/json; charset=utf-8',
      });
      res.end(
        JSON.stringify({
          error: 'Server gagal memproses permintaan.',
        })
      );
    }
  }
}

server.listen(port, () => {
  console.log(`CampusPrint running at http://localhost:${port}`);
});
