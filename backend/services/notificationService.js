const { sql, getPool } = require('../config/db');

/**
 * Create one notification for one user using unified PascalCase Notifications table.
 * If `tx` is omitted, failures are logged without breaking the caller's operation.
 */
async function notify(userId, type, title, message, related, tx) {
  if (!userId) return;
  const rel = related || {};

  const run = async () => {
    const request = tx ? new sql.Request(tx) : (await getPool()).request();
    await request
      .input('UserID', sql.Int, userId)
      .input('NotificationType', sql.NVarChar(50), String(type || 'System').slice(0, 50))
      .input('Title', sql.NVarChar(255), String(title || '').slice(0, 255))
      .input('Message', sql.NVarChar(sql.MAX), String(message || ''))
      .input('RelatedEntityType', sql.NVarChar(50), rel.type || null)
      .input('RelatedEntityID', sql.Int, rel.id === undefined ? null : rel.id)
      .query(`
        IF OBJECT_ID('Notifications', 'U') IS NOT NULL
        INSERT INTO Notifications (UserID, NotificationType, Title, Message, RelatedEntityType, RelatedEntityID)
        VALUES (@UserID, @NotificationType, @Title, @Message, @RelatedEntityType, @RelatedEntityID)
      `);
  };

  if (tx) return run();

  try {
    await run();
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
}

module.exports = { notify };
