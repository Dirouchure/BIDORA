const { sql, getPool } = require('../config/db');

async function listNotifications(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
  const unreadOnly = req.query.unread === 'true';

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .input('Offset', sql.Int, (page - 1) * limit)
      .input('Limit', sql.Int, limit)
      .query(`
        SELECT NotificationID, NotificationType, Title, TitleOromoo, Message, MessageOromoo,
               RelatedEntityType, RelatedEntityID, IsRead, CreatedAt,
               COUNT(*) OVER() AS total_count
        FROM Notifications
        WHERE UserID = @UserID ${unreadOnly ? 'AND IsRead = 0' : ''}
        ORDER BY CreatedAt DESC, NotificationID DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const rows = r.recordset;
    res.json({
      success: true,
      page,
      limit,
      total: rows.length > 0 ? rows[0].total_count : 0,
      notifications: rows.map(({ total_count, ...rest }) => rest),
    });
  } catch (err) {
    console.error('listNotifications error:', err);
    res.status(500).json({ success: false, error: 'Failed to load notifications' });
  }
}

async function unreadCount(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query('SELECT COUNT(*) AS unread FROM Notifications WHERE UserID = @UserID AND IsRead = 0');
    res.json({ success: true, unread: r.recordset[0].unread });
  } catch (err) {
    console.error('unreadCount error:', err);
    res.status(500).json({ success: false, error: 'Failed to count notifications' });
  }
}

async function markRead(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid notification ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('NotificationID', sql.Int, id)
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        UPDATE Notifications
        SET IsRead = 1, ReadAt = GETDATE()
        WHERE NotificationID = @NotificationID AND UserID = @UserID
      `);

    if (r.rowsAffected[0] === 0) {
      return res.status(404).json({ success: false, error: 'Notification not found' });
    }
    res.json({ success: true, message: 'Marked as read', NotificationID: id });
  } catch (err) {
    console.error('markRead error:', err);
    res.status(500).json({ success: false, error: 'Failed to update notification' });
  }
}

async function markAllRead(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        UPDATE Notifications
        SET IsRead = 1, ReadAt = GETDATE()
        WHERE UserID = @UserID AND IsRead = 0
      `);
    res.json({ success: true, message: 'All marked as read', updated: r.rowsAffected[0] });
  } catch (err) {
    console.error('markAllRead error:', err);
    res.status(500).json({ success: false, error: 'Failed to mark all notifications read' });
  }
}

module.exports = { listNotifications, unreadCount, markRead, markAllRead };
