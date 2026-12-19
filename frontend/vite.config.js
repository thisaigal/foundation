import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadLocalEnvFiles() {
  const candidates = [
    path.resolve(__dirname, '../.env'),
    path.resolve(__dirname, '../.env.local'),
    path.resolve(__dirname, '.env'),
    path.resolve(__dirname, '.env.local')
  ];
  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) continue;
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

const API_ROUTES = {
  '/api/v1/health': () => import('./api/v1/health.js'),
  '/api/v1/auth/login': () => import('./api/v1/auth/login.js'),
  '/api/v1/auth/register': () => import('./api/v1/auth/register.js'),
  '/api/v1/donations': () => import('./api/v1/donations/index.js'),
  '/api/v1/donations/my': () => import('./api/v1/donations/my.js'),
  '/api/v1/payments/create': () => import('./api/v1/payments/create.js'),
  '/api/v1/payments/verify': () => import('./api/v1/payments/verify.js'),
  '/api/v1/payments/webhook': () => import('./api/v1/payments/webhook.js'),
  '/api/v1/admin/donations': () => import('./api/v1/admin/donations.js'),
  '/api/v1/admin/users': () => import('./api/v1/admin/users.js'),
  '/api/v1/admin/audit-logs': () => import('./api/v1/admin/audit-logs.js')
};

function localVercelApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      loadLocalEnvFiles();
      server.middlewares.use(async (req, res, next) => {
        const pathname = String(req.url || '').split('?')[0];
        const loader = API_ROUTES[pathname];
        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (payload) => {
          if (!res.headersSent) {
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
          }
          res.end(JSON.stringify(payload));
        };

        if (!loader) {
          if (pathname.startsWith('/api/v1/')) {
            return res.status(404).json({ message: 'API route not found.' });
          }
          return next();
        }

        try {
          const mod = await loader();
          await mod.default(req, res);
        } catch (err) {
          if (!res.headersSent) {
            res.status(500).json({ message: err?.message || 'Local API middleware error.' });
          }
        }
      });
    }
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-supabase': ['@supabase/supabase-js']
        }
      }
    }
  },
  server: {
    port: 5173,
    open: true
  }
});
