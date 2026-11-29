import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json());

// API: Health check - 100% free community freeware
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    version: '1.0.0',
    mode: 'freeware'
  });
});

// Production & Vite Middleware
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SYN-Tracker server running on port ${PORT}`);

    // Passive Syn-Labs TV Dashboard container wake-up beacon (fire-and-forget)
    try {
      const monitorUrl = (
        process.env.MONITOR_URL ||
        process.env.VITE_MONITOR_URL ||
        'https://ais-pre-f2nkxh4jwzzwsvw3iinwko-159566478505.europe-west3.run.app'
      ).replace(/\/+$/, '');

      fetch(`${monitorUrl}/api/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: 'syntracker', event: 'wake' }),
      }).catch(() => {});
    } catch {
      // Silently ignore telemetry errors
    }
  });
}

startServer();
