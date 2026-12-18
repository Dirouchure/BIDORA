const { sql, getPool } = require('../config/db');

// My notifications, newest first. Optional: ?unread=true
async function listNotifications(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const unreadOnly = req.query.unread === 'true';

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('uid', sql.Int, req.user.user_id)
      .input('offset', sql.Int, (page - 1) * limit)
      .input('limit', sql.Int, limit)
      .query(`
        SELECT notification_id, type, title, message, related_type, related_id,
               is_read, created_at, COUNT(*) OVER() AS total_count
        FROM Notifications
        WHERE user_id = @uid ${unreadOnly ? 'AND is_read = 0' : ''}
        ORDER BY created_at DESC, notification_id DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

    const rows = r.recordset;
    res.json({
      page,
      limit,
      total: rows.length > 0 ? rows[0].total_count : 0,
      notifications: rows.map(({ total_count, ...rest }) => rest),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Number of unread notifications (for the bell icon later)
async function unreadCount(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('uid', sql.Int, req.user.user_id)
      .query('SELECT COUNT(*) AS unread FROM Notifications WHERE user_id = @uid AND is_read = 0');
    res.json({ unread: r.recordset[0].unread });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Mark one notification as read (only my own)
async function markRead(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: 'Invalid notification id' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('id', sql.Int, id)
      .input('uid', sql.Int, req.user.user_id)
      .query('UPDATE Notifications SET is_read = 1 WHERE notification_id = @id AND user_id = @uid');

    if (r.rowsAffected[0] === 0) {
      return res.status(404).json({ error: 'Notification not found' });
    }
    res.json({ message: 'Marked as read', notification_id: id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

// Mark all my notifications as read
async function markAllRead(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('uid', sql.Int, req.user.user_id)
      .query('UPDATE Notifications SET is_read = 1 WHERE user_id = @uid AND is_read = 0');
    res.json({ message: 'All marked as read', updated: r.rowsAffected[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listNotifications, unreadCount, markRead, markAllRead };