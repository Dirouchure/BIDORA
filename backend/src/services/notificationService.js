const { sql, getPool } = require('../config/db');

// Create one notification for one user.
// Pass `tx` to save it inside the same transaction as the change it reports
// (both succeed or both fail). Without `tx`, a failure is only logged,
// so a notification problem never breaks the main action.
async function notify(userId, type, title, message, related, tx) {
  const rel = related || {};

  const run = async () => {
    const request = tx ? new sql.Request(tx) : (await getPool()).request();
    await request
      .input('user_id', sql.Int, userId)
      .input('type', sql.NVarChar(30), type)
      .input('title', sql.NVarChar(150), String(title).slice(0, 150))
      .input('message', sql.NVarChar(500), String(message).slice(0, 500))
      .input('related_type', sql.NVarChar(20), rel.type || null)
      .input('related_id', sql.Int, rel.id === undefined ? null : rel.id)
      .query(`INSERT INTO Notifications (user_id, type, title, message, related_type, related_id)
              VALUES (@user_id, @type, @title, @message, @related_type, @related_id)`);
  };

  if (tx) return run();

  try {
    await run();
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
}

module.exports = { notify };