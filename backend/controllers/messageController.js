/**
 * BIDORA Message Controller (Unified PascalCase SSMS Schema)
 * Handles buyer-seller messaging and notifications.
 */

const { sql, getPool } = require('../config/db');
const { notify } = require('../services/notificationService');

async function sendMessage(req, res) {
  const b = req.body || {};
  const receiverId = parseInt(b.receiverId || b.ReceiverID, 10);
  const productId = b.productId || b.ProductID ? parseInt(b.productId || b.ProductID, 10) : null;
  const subject = b.subject ? String(b.subject).trim().slice(0, 255) : null;
  const messageText = String(b.messageText || b.MessageText || b.message || '').trim();
  const senderId = req.user.UserID;

  if (!Number.isInteger(receiverId) || receiverId <= 0) {
    return res.status(400).json({ success: false, error: 'Valid receiverId is required' });
  }
  if (!messageText) {
    return res.status(400).json({ success: false, error: 'Message text is required' });
  }
  if (senderId === receiverId) {
    return res.status(400).json({ success: false, error: 'You cannot send a message to yourself' });
  }

  try {
    const pool = await getPool();
    const receiverCheck = await pool
      .request()
      .input('ReceiverID', sql.Int, receiverId)
      .query('SELECT UserID, FullName FROM Users WHERE UserID = @ReceiverID AND IsActive = 1');

    if (receiverCheck.recordset.length === 0) {
      return res.status(404).json({ success: false, error: 'Recipient not found' });
    }

    if (productId) {
      const productCheck = await pool
        .request()
        .input('ProductID', sql.Int, productId)
        .query('SELECT ProductID FROM Products WHERE ProductID = @ProductID');
      if (productCheck.recordset.length === 0) {
        return res.status(404).json({ success: false, error: 'Product not found' });
      }
    }

    const result = await pool
      .request()
      .input('SenderID', sql.Int, senderId)
      .input('ReceiverID', sql.Int, receiverId)
      .input('ProductID', sql.Int, productId)
      .input('Subject', sql.NVarChar(255), subject)
      .input('MessageText', sql.NVarChar(sql.MAX), messageText)
      .query(`
        INSERT INTO Messages (SenderID, ReceiverID, ProductID, Subject, MessageText)
        OUTPUT INSERTED.*
        VALUES (@SenderID, @ReceiverID, @ProductID, @Subject, @MessageText)
      `);

    const msg = result.recordset[0];
    await notify(
      receiverId,
      'Message',
      'New message received',
      `You received a message${subject ? `: ${subject}` : ''}.`,
      { type: 'message', id: msg.MessageID }
    );

    res.status(201).json({ success: true, message: 'Message sent', data: msg });
  } catch (err) {
    console.error('sendMessage error:', err);
    res.status(500).json({ success: false, error: 'Failed to send message' });
  }
}

async function getInbox(req, res) {
  try {
    const pool = await getPool();
    const unreadOnly = req.query.unreadOnly === 'true';

    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT m.MessageID, m.SenderID, m.ReceiverID, m.ProductID, m.Subject, m.MessageText,
               m.IsRead, m.CreatedAt, m.ParentMessageID,
               sender.FullName AS SenderName, sender.Email AS SenderEmail,
               p.ProductName, p.ImageURL AS ProductImage
        FROM Messages m
        INNER JOIN Users sender ON m.SenderID = sender.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.ReceiverID = @UserID AND m.IsDeleted = 0 ${unreadOnly ? 'AND m.IsRead = 0' : ''}
        ORDER BY m.CreatedAt DESC, m.MessageID DESC
      `);

    res.json({ success: true, messages: r.recordset });
  } catch (err) {
    console.error('getInbox error:', err);
    res.status(500).json({ success: false, error: 'Failed to load inbox' });
  }
}

async function getSentMessages(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT m.MessageID, m.SenderID, m.ReceiverID, m.ProductID, m.Subject, m.MessageText,
               m.IsRead, m.CreatedAt, m.ParentMessageID,
               receiver.FullName AS ReceiverName, receiver.Email AS ReceiverEmail,
               p.ProductName, p.ImageURL AS ProductImage
        FROM Messages m
        INNER JOIN Users receiver ON m.ReceiverID = receiver.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.SenderID = @UserID AND m.IsDeleted = 0
        ORDER BY m.CreatedAt DESC, m.MessageID DESC
      `);

    res.json({ success: true, messages: r.recordset });
  } catch (err) {
    console.error('getSentMessages error:', err);
    res.status(500).json({ success: false, error: 'Failed to load sent messages' });
  }
}

async function getConversation(req, res) {
  const otherId = parseInt(req.params.userId, 10);
  if (!Number.isInteger(otherId) || otherId <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid user ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('Me', sql.Int, req.user.UserID)
      .input('Other', sql.Int, otherId)
      .query(`
        SELECT m.*, s.FullName AS SenderName, rc.FullName AS ReceiverName, p.ProductName
        FROM Messages m
        INNER JOIN Users s ON m.SenderID = s.UserID
        INNER JOIN Users rc ON m.ReceiverID = rc.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.IsDeleted = 0
          AND ((m.SenderID = @Me AND m.ReceiverID = @Other) OR (m.SenderID = @Other AND m.ReceiverID = @Me))
        ORDER BY m.CreatedAt ASC, m.MessageID ASC
      `);

    await pool
      .request()
      .input('Me', sql.Int, req.user.UserID)
      .input('Other', sql.Int, otherId)
      .query(`
        UPDATE Messages SET IsRead = 1, ReadAt = GETDATE()
        WHERE ReceiverID = @Me AND SenderID = @Other AND IsRead = 0
      `);

    res.json({ success: true, messages: r.recordset });
  } catch (err) {
    console.error('getConversation error:', err);
    res.status(500).json({ success: false, error: 'Failed to load conversation' });
  }
}

async function getMessageById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid message ID' });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('MessageID', sql.Int, id)
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT m.*, s.FullName AS SenderName, rc.FullName AS ReceiverName, p.ProductName
        FROM Messages m
        INNER JOIN Users s ON m.SenderID = s.UserID
        INNER JOIN Users rc ON m.ReceiverID = rc.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.MessageID = @MessageID AND (m.SenderID = @UserID OR m.ReceiverID = @UserID)
      `);

    if (r.recordset.length === 0) {
      return res.status(404).json({ success: false, error: 'Message not found' });
    }
    res.json({ success: true, message: r.recordset[0] });
  } catch (err) {
    console.error('getMessageById error:', err);
    res.status(500).json({ success: false, error: 'Failed to load message' });
  }
}

async function replyToMessage(req, res) {
  const parentId = parseInt(req.params.id, 10);
  const messageText = String(req.body?.messageText || req.body?.message || '').trim();
  if (!Number.isInteger(parentId) || parentId <= 0 || !messageText) {
    return res.status(400).json({ success: false, error: 'Valid message ID and reply text are required' });
  }

  try {
    const pool = await getPool();
    const pRes = await pool
      .request()
      .input('ID', sql.Int, parentId)
      .query('SELECT SenderID, ReceiverID, ProductID, Subject FROM Messages WHERE MessageID = @ID');
    const parent = pRes.recordset[0];
    if (!parent) return res.status(404).json({ success: false, error: 'Original message not found' });

    const uid = req.user.UserID;
    if (parent.SenderID !== uid && parent.ReceiverID !== uid) {
      return res.status(403).json({ success: false, error: 'Access denied' });
    }
    const receiverId = parent.SenderID === uid ? parent.ReceiverID : parent.SenderID;

    const ins = await pool
      .request()
      .input('SenderID', sql.Int, uid)
      .input('ReceiverID', sql.Int, receiverId)
      .input('ProductID', sql.Int, parent.ProductID || null)
      .input('Subject', sql.NVarChar(255), parent.Subject ? `Re: ${parent.Subject}` : 'Reply')
      .input('MessageText', sql.NVarChar(sql.MAX), messageText)
      .input('ParentID', sql.Int, parentId)
      .query(`
        INSERT INTO Messages (SenderID, ReceiverID, ProductID, Subject, MessageText, ParentMessageID)
        OUTPUT INSERTED.*
        VALUES (@SenderID, @ReceiverID, @ProductID, @Subject, @MessageText, @ParentID)
      `);

    await notify(
      receiverId,
      'Message',
      'New message reply',
      messageText.slice(0, 120),
      { type: 'message', id: ins.recordset[0].MessageID }
    );

    res.status(201).json({ success: true, data: ins.recordset[0] });
  } catch (err) {
    console.error('replyToMessage error:', err);
    res.status(500).json({ success: false, error: 'Failed to reply' });
  }
}

async function markAsRead(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid ID' });

  try {
    const pool = await getPool();
    await pool
      .request()
      .input('ID', sql.Int, id)
      .input('UserID', sql.Int, req.user.UserID)
      .query('UPDATE Messages SET IsRead = 1, ReadAt = GETDATE() WHERE MessageID = @ID AND ReceiverID = @UserID');
    res.json({ success: true });
  } catch (err) {
    console.error('markAsRead error:', err);
    res.status(500).json({ success: false, error: 'Failed to mark message read' });
  }
}

async function markAllAsRead(req, res) {
  try {
    const pool = await getPool();
    await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query('UPDATE Messages SET IsRead = 1, ReadAt = GETDATE() WHERE ReceiverID = @UserID AND IsRead = 0');
    res.json({ success: true });
  } catch (err) {
    console.error('markAllAsRead error:', err);
    res.status(500).json({ success: false, error: 'Failed to mark all read' });
  }
}

async function deleteMessage(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid ID' });

  try {
    const pool = await getPool();
    await pool
      .request()
      .input('ID', sql.Int, id)
      .input('UserID', sql.Int, req.user.UserID)
      .query('UPDATE Messages SET IsDeleted = 1 WHERE MessageID = @ID AND (SenderID = @UserID OR ReceiverID = @UserID)');
    res.json({ success: true });
  } catch (err) {
    console.error('deleteMessage error:', err);
    res.status(500).json({ success: false, error: 'Failed to delete message' });
  }
}

async function getContacts(req, res) {
  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input('UserID', sql.Int, req.user.UserID)
      .query(`
        SELECT DISTINCT u.UserID, u.FullName, u.Email
        FROM Users u
        WHERE u.UserID IN (
          SELECT ReceiverID FROM Messages WHERE SenderID = @UserID AND IsDeleted = 0
          UNION
          SELECT SenderID FROM Messages WHERE ReceiverID = @UserID AND IsDeleted = 0
        )
        ORDER BY u.FullName
      `);
    res.json({ success: true, contacts: r.recordset });
  } catch (err) {
    console.error('getContacts error:', err);
    res.status(500).json({ success: false, error: 'Failed to load contacts' });
  }
}

module.exports = {
  sendMessage,
  getInbox,
  getSentMessages,
  getConversation,
  getMessageById,
  replyToMessage,
  markAsRead,
  markAllAsRead,
  deleteMessage,
  getContacts,
};
