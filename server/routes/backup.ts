import express from 'express';
import multer from 'multer';
import JSZip from 'jszip';
import path from 'path';
import fs from 'fs';
import { exportDbBuffer, reloadFromBuffer, saveDatabase, queryOne } from '../db/database.js';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } }); // 200MB

/**
 * Helper to recursively add directory to JSZip
 */
function addDirectoryToZip(zip: JSZip, localDirPath: string, zipPrefix: string) {
  if (!fs.existsSync(localDirPath)) return;
  const items = fs.readdirSync(localDirPath);
  items.forEach((item) => {
    const fullPath = path.join(localDirPath, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      const folder = zip.folder(`${zipPrefix}/${item}`);
      if (folder) {
        addDirectoryToZip(zip, fullPath, `${zipPrefix}/${item}`);
      }
    } else {
      const content = fs.readFileSync(fullPath);
      zip.file(`${zipPrefix}/${item}`, content);
    }
  });
}

/**
 * GET /api/backup/download - Generate & download real ZIP backup file
 */
router.get('/download', async (req, res) => {
  try {
    saveDatabase();
    const zip = new JSZip();

    // 1. Add SQLite Database binary
    const dbBuffer = exportDbBuffer();
    zip.file('student360.db', dbBuffer);

    // 2. Add Uploads directory
    const uploadsDir = path.join(process.cwd(), 'uploads');
    addDirectoryToZip(zip, uploadsDir, 'uploads');

    // 3. Add Manifest
    const now = new Date();
    const studentCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM students')?.count || 0;
    const manifest = {
      app: 'STUDENT360',
      version: '1.0.0',
      createdAt: now.toISOString(),
      studentCount,
    };
    zip.file('manifest.json', JSON.stringify(manifest, null, 2));

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });

    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const filename = `Student360_Backup_${y}-${m}-${d}_${hh}${mm}.zip`;

    // Also save copy in /backups
    const backupDir = path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    fs.writeFileSync(path.join(backupDir, filename), zipBuffer);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(zipBuffer);
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/backup/restore - Restore from uploaded ZIP file with safety backup
 */
router.post('/restore', upload.single('file'), async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, error: 'Vui lòng chọn file backup ZIP.' });
    }

    // 1. Create a safety backup of current state before restoration
    const safetyZip = new JSZip();
    safetyZip.file('student360.db', exportDbBuffer());
    addDirectoryToZip(safetyZip, path.join(process.cwd(), 'uploads'), 'uploads');
    const safetyBuffer = await safetyZip.generateAsync({ type: 'nodebuffer' });
    const safetyFilename = `safety_backup_before_restore_${Date.now()}.zip`;
    fs.writeFileSync(path.join(process.cwd(), 'backups', safetyFilename), safetyBuffer);

    // 2. Read and extract the uploaded ZIP
    const zip = await JSZip.loadAsync(req.file.buffer);

    // Look for student360.db
    let dbFile = zip.file('student360.db');
    if (!dbFile) {
      // Check subfolders
      const dbEntry = Object.keys(zip.files).find((name) => name.endsWith('.db') || name.endsWith('student360.db'));
      if (dbEntry) {
        dbFile = zip.file(dbEntry);
      }
    }

    if (!dbFile) {
      return res.status(400).json({
        success: false,
        error: 'File ZIP không hợp lệ: Không tìm thấy tệp cơ sở dữ liệu student360.db.',
      });
    }

    const restoredDbBuffer = await dbFile.async('nodebuffer');
    await reloadFromBuffer(restoredDbBuffer);

    // Extract uploaded files into uploads/
    const uploadsDir = path.join(process.cwd(), 'uploads');
    for (const relativePath of Object.keys(zip.files)) {
      if (relativePath.startsWith('uploads/') && !zip.files[relativePath].dir) {
        const fileData = await zip.files[relativePath].async('nodebuffer');
        const targetPath = path.join(process.cwd(), relativePath);
        const parentDir = path.dirname(targetPath);
        if (!fs.existsSync(parentDir)) {
          fs.mkdirSync(parentDir, { recursive: true });
        }
        fs.writeFileSync(targetPath, fileData);
      }
    }

    const newStudentCount = queryOne<{ count: number }>('SELECT COUNT(*) as count FROM students')?.count || 0;

    res.json({
      success: true,
      message: `Khôi phục thành công! Đã tải lại toàn bộ cơ sở dữ liệu và tệp đính kèm (${newStudentCount} học sinh).`,
      safetyBackup: safetyFilename,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
