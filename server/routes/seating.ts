import express from 'express';
import { query, queryOne, run, transaction } from '../db/database.js';

const router = express.Router();

/**
 * GET /api/seating - Get current seating layout & student positions
 */
router.get('/', (req, res) => {
  try {
    const seats = query<any>(`
      SELECT sp.*, s.full_name, s.student_code, s.avatar, s.gender
      FROM seating_positions sp
      JOIN students s ON sp.student_id = s.id
    `);

    const allStudents = query<any>('SELECT id, full_name, student_code, avatar, gender FROM students ORDER BY full_name ASC');
    const assignedIds = new Set(seats.map((s) => s.student_id));
    const unassigned = allStudents.filter((s) => !assignedIds.has(s.id));

    // Get grid config from app_settings
    const rowsSetting = queryOne<any>('SELECT value FROM app_settings WHERE key = "seating_rows"');
    const colsSetting = queryOne<any>('SELECT value FROM app_settings WHERE key = "seating_cols"');

    const rows = rowsSetting ? Number(rowsSetting.value) : 5;
    const cols = colsSetting ? Number(colsSetting.value) : 6;

    res.json({
      success: true,
      grid: { rows, cols },
      seats,
      unassigned,
      totalStudents: allStudents.length,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/seating - Save seating positions
 */
router.post('/', (req, res) => {
  try {
    const { seats, grid } = req.body; // seats: [{ student_id, row_index, col_index }]

    if (!Array.isArray(seats)) {
      return res.status(400).json({ success: false, error: 'Dữ liệu sơ đồ không hợp lệ.' });
    }

    transaction(() => {
      if (grid) {
        if (grid.rows) {
          run('INSERT OR REPLACE INTO app_settings (key, value) VALUES ("seating_rows", ?)', [String(grid.rows)]);
        }
        if (grid.cols) {
          run('INSERT OR REPLACE INTO app_settings (key, value) VALUES ("seating_cols", ?)', [String(grid.cols)]);
        }
      }

      run('DELETE FROM seating_positions');

      seats.forEach((seat: any) => {
        if (!seat.student_id || seat.row_index === undefined || seat.col_index === undefined) return;
        const id = `seat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
        run(
          'INSERT INTO seating_positions (id, student_id, row_index, col_index) VALUES (?, ?, ?, ?)',
          [id, seat.student_id, Number(seat.row_index), Number(seat.col_index)]
        );
      });
    });

    res.json({ success: true, message: 'Đã lưu sơ đồ chỗ ngồi.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/seating/shuffle - Auto-shuffle student positions across grid
 */
router.post('/shuffle', (req, res) => {
  try {
    const { rows = 5, cols = 6 } = req.body;
    const allStudents = query<any>('SELECT id FROM students');
    if (allStudents.length === 0) {
      return res.json({ success: true, message: 'Chưa có học sinh để xếp chỗ.' });
    }

    // Shuffle students array
    const shuffled = [...allStudents].sort(() => Math.random() - 0.5);

    // Generate available grid slots
    const slots: Array<{ row: number; col: number }> = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        slots.push({ row: r, col: c });
      }
    }

    transaction(() => {
      run('DELETE FROM seating_positions');
      shuffled.forEach((stu, idx) => {
        if (idx < slots.length) {
          const slot = slots[idx];
          const id = `seat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
          run(
            'INSERT INTO seating_positions (id, student_id, row_index, col_index) VALUES (?, ?, ?, ?)',
            [id, stu.id, slot.row, slot.col]
          );
        }
      });
    });

    res.json({ success: true, message: 'Đã xáo trộn và xếp lại sơ đồ chỗ ngồi ngẫu nhiên.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /api/seating/reset - Clear all seating positions
 */
router.post('/reset', (req, res) => {
  try {
    run('DELETE FROM seating_positions');
    res.json({ success: true, message: 'Đã thiết lập lại sơ đồ chỗ ngồi.' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
