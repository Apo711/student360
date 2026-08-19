import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { initDatabase } from './server/db/database.js';

import studentsRouter from './server/routes/students.js';
import syllabusRouter from './server/routes/syllabus.js';
import lessonsRouter from './server/routes/lessons.js';
import quickLogsRouter from './server/routes/quickLogs.js';
import attendanceRouter from './server/routes/attendance.js';
import academicRouter from './server/routes/academic.js';
import worksheetsRouter from './server/routes/worksheets.js';
import seatingRouter from './server/routes/seating.js';
import dashboardRouter from './server/routes/dashboard.js';
import searchRouter from './server/routes/search.js';
import aiRouter from './server/routes/ai.js';
import backupRouter from './server/routes/backup.js';

const PORT = 3000;

async function startServer() {
  const app = express();

  // Initialize SQLite database
  await initDatabase();
  console.log('STUDENT360 SQLite Database initialized successfully.');

  // Global Middlewares
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Serve static uploads
  const uploadsPath = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsPath)) {
    fs.mkdirSync(uploadsPath, { recursive: true });
  }
  app.use('/uploads', express.static(uploadsPath));

  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'STUDENT360', time: new Date().toISOString() });
  });

  // Mount API Endpoints
  app.use('/api/students', studentsRouter);
  app.use('/api/syllabus', syllabusRouter);
  app.use('/api/lessons', lessonsRouter);
  app.use('/api/quick-logs', quickLogsRouter);
  app.use('/api/attendance', attendanceRouter);
  app.use('/api/academic', academicRouter);
  app.use('/api/worksheets', worksheetsRouter);
  app.use('/api/seating', seatingRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api/backup', backupRouter);

  // Vite middleware for development or Static bundle for production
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
    console.log(`====================================================`);
    console.log(` STUDENT360 Server running on http://0.0.0.0:${PORT}`);
    console.log(` Tagline: "Hồ sơ học sinh · Ghi nhận mỗi ngày · Hiểu từng em"`);
    console.log(`====================================================`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start STUDENT360 server:', err);
  process.exit(1);
});
