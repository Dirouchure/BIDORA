/**
 * BIDORA Message Controller
 * Handles buyer-seller messaging and communication
 */

const { getPool } = require('../config/db');
const sql = require('mssql');

/**
 * Send a message
 * POST /api/messages
 */
async function sendMessage(req, res) {
  const { receiverId, productId, subject, messageText } = req.body;
  const senderId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify receiver exists
    const receiverCheck = await pool.request()
      .input('ReceiverID', sql.Int, receiverId)
      .query('SELECT UserID FROM Users WHERE UserID = @ReceiverID AND IsActive = 1');

    if (receiverCheck.recordset.length === 0) {
      return res.error('error.notFound', 404);
    }

    // Verify product exists if provided
    if (productId) {
      const productCheck = await pool.request()
        .input('ProductID', sql.Int, productId)
        .query('SELECT ProductID FROM Products WHERE ProductID = @ProductID');

      if (productCheck.recordset.length === 0) {
        return res.error('product.notFound', 404);
      }
    }

    // Cannot send message to self
    if (senderId === receiverId) {
      return res.error('message.cannotSendToSelf', 400);
    }

    // Insert message
    const result = await pool.request()
      .input('SenderID', sql.Int, senderId)
      .input('ReceiverID', sql.Int, receiverId)
      .input('ProductID', sql.Int, productId || null)
      .input('Subject', sql.NVarChar(255), subject || null)
      .input('MessageText', sql.NVarChar(sql.MAX), messageText)
      .query(`
        INSERT INTO Messages (SenderID, ReceiverID, ProductID, Subject, MessageText)
        OUTPUT INSERTED.*
        VALUES (@SenderID, @ReceiverID, @ProductID, @Subject, @MessageText)
      `);

    const message = result.recordset[0];

    // Create notification for receiver
    await pool.request()
      .input('UserID', sql.Int, receiverId)
      .input('Title', sql.NVarChar(255), 'New message received')
      .input('TitleOromoo', sql.NVarChar(255), 'Ergaan haaraa argame')
      .input('Message', sql.NVarChar(sql.MAX), `You have a new message${subject ? ': ' + subject : ''}`)
      .input('MessageOromoo', sql.NVarChar(sql.MAX), `Ergaa haaraa argattan${subject ? ': ' + subject : ''}`)
      .input('EntityID', sql.Int, message.MessageID)
      .query(`
        INSERT INTO Notifications 
          (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
           RelatedEntityType, RelatedEntityID)
        VALUES 
          (@UserID, 'Message', @Title, @TitleOromoo, @Message, @MessageOromoo, 
           'Message', @EntityID)
      `);

    return res.success(message, 'message.messageSent');
  } catch (error) {
    console.error('Error sending message:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get inbox messages
 * GET /api/messages/inbox
 */
async function getInbox(req, res) {
  const userId = req.user.userId;
  const { unreadOnly = false, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    let unreadFilter = '';
    if (unreadOnly === 'true' || unreadOnly === true) {
      unreadFilter = 'AND m.IsRead = 0';
    }

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          m.MessageID,
          m.SenderID,
          m.ProductID,
          m.Subject,
          m.MessageText,
          m.IsRead,
          m.CreatedAt,
          m.ParentMessageID,
          sender.FirstName + ' ' + sender.LastName AS SenderName,
          sender.Email AS SenderEmail,
          p.ProductName,
          p.ProductNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS ProductImage,
          (SELECT COUNT(*) FROM Messages WHERE ParentMessageID = m.MessageID) AS ReplyCount
        FROM Messages m
        INNER JOIN Users sender ON m.SenderID = sender.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.ReceiverID = @UserID ${unreadFilter}
        ORDER BY m.CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    // Get total count
    let countQuery = `SELECT COUNT(*) AS Total FROM Messages WHERE ReceiverID = @UserID ${unreadFilter}`;
    const countResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query(countQuery);

    const total = countResult.recordset[0].Total;

    // Get unread count
    const unreadResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT COUNT(*) AS UnreadCount FROM Messages WHERE ReceiverID = @UserID AND IsRead = 0');

    return res.json({
      success: true,
      data: {
        messages: req.transformBilingual(result.recordset),
        unreadCount: unreadResult.recordset[0].UnreadCount,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching inbox:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get sent messages
 * GET /api/messages/sent
 */
async function getSentMessages(req, res) {
  const userId = req.user.userId;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          m.MessageID,
          m.ReceiverID,
          m.ProductID,
          m.Subject,
          m.MessageText,
          m.IsRead,
          m.CreatedAt,
          m.ParentMessageID,
          receiver.FirstName + ' ' + receiver.LastName AS ReceiverName,
          receiver.Email AS ReceiverEmail,
          p.ProductName,
          p.ProductNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS ProductImage
        FROM Messages m
        INNER JOIN Users receiver ON m.ReceiverID = receiver.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.SenderID = @UserID
        ORDER BY m.CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT COUNT(*) AS Total FROM Messages WHERE SenderID = @UserID');

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        messages: req.transformBilingual(result.recordset),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching sent messages:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get message thread/conversation
 * GET /api/messages/conversation/:userId
 */
async function getConversation(req, res) {
  const { userId: otherUserId } = req.params;
  const currentUserId = req.user.userId;
  const { page = 1, limit = 50 } = req.query;
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    // Get messages between two users
    const result = await pool.request()
      .input('User1', sql.Int, currentUserId)
      .input('User2', sql.Int, parseInt(otherUserId))
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, parseInt(limit))
      .query(`
        SELECT 
          m.MessageID,
          m.SenderID,
          m.ReceiverID,
          m.ProductID,
          m.Subject,
          m.MessageText,
          m.IsRead,
          m.CreatedAt,
          sender.FirstName + ' ' + sender.LastName AS SenderName,
          receiver.FirstName + ' ' + receiver.LastName AS ReceiverName,
          p.ProductName,
          p.ProductNameOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS ProductImage,
          CASE WHEN m.SenderID = @User1 THEN 1 ELSE 0 END AS IsMine
        FROM Messages m
        INNER JOIN Users sender ON m.SenderID = sender.UserID
        INNER JOIN Users receiver ON m.ReceiverID = receiver.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE (m.SenderID = @User1 AND m.ReceiverID = @User2)
           OR (m.SenderID = @User2 AND m.ReceiverID = @User1)
        ORDER BY m.CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    // Mark unread messages as read
    await pool.request()
      .input('ReceiverID', sql.Int, currentUserId)
      .input('SenderID', sql.Int, parseInt(otherUserId))
      .query(`
        UPDATE Messages 
        SET IsRead = 1, ReadAt = GETDATE()
        WHERE ReceiverID = @ReceiverID 
          AND SenderID = @SenderID 
          AND IsRead = 0
      `);

    const countResult = await pool.request()
      .input('User1', sql.Int, currentUserId)
      .input('User2', sql.Int, parseInt(otherUserId))
      .query(`
        SELECT COUNT(*) AS Total 
        FROM Messages 
        WHERE (SenderID = @User1 AND ReceiverID = @User2)
           OR (SenderID = @User2 AND ReceiverID = @User1)
      `);

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        messages: req.transformBilingual(result.recordset),
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get message by ID
 * GET /api/messages/:id
 */
async function getMessageById(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('MessageID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT 
          m.MessageID,
          m.SenderID,
          m.ReceiverID,
          m.ProductID,
          m.Subject,
          m.MessageText,
          m.IsRead,
          m.CreatedAt,
          m.ParentMessageID,
          sender.FirstName + ' ' + sender.LastName AS SenderName,
          sender.Email AS SenderEmail,
          receiver.FirstName + ' ' + receiver.LastName AS ReceiverName,
          receiver.Email AS ReceiverEmail,
          p.ProductName,
          p.ProductNameOromoo,
          p.Description,
          p.DescriptionOromoo,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS ProductImage
        FROM Messages m
        INNER JOIN Users sender ON m.SenderID = sender.UserID
        INNER JOIN Users receiver ON m.ReceiverID = receiver.UserID
        LEFT JOIN Products p ON m.ProductID = p.ProductID
        WHERE m.MessageID = @MessageID 
          AND (m.SenderID = @UserID OR m.ReceiverID = @UserID)
      `);

    if (result.recordset.length === 0) {
      return res.error('error.notFound', 404);
    }

    const message = result.recordset[0];

    // Mark as read if user is receiver
    if (message.ReceiverID === userId && !message.IsRead) {
      await pool.request()
        .input('MessageID', sql.Int, id)
        .query('UPDATE Messages SET IsRead = 1, ReadAt = GETDATE() WHERE MessageID = @MessageID');
      
      message.IsRead = true;
    }

    // Get replies if this is a parent message
    const repliesResult = await pool.request()
      .input('ParentMessageID', sql.Int, id)
      .query(`
        SELECT 
          m.MessageID,
          m.SenderID,
          m.MessageText,
          m.CreatedAt,
          sender.FirstName + ' ' + sender.LastName AS SenderName
        FROM Messages m
        INNER JOIN Users sender ON m.SenderID = sender.UserID
        WHERE m.ParentMessageID = @ParentMessageID
        ORDER BY m.CreatedAt ASC
      `);

    message.replies = repliesResult.recordset;

    return res.json({
      success: true,
      data: req.transformBilingual(message)
    });
  } catch (error) {
    console.error('Error fetching message:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Reply to a message
 * POST /api/messages/:id/reply
 */
async function replyToMessage(req, res) {
  const { id } = req.params;
  const { messageText } = req.body;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Get original message
    const originalMessage = await pool.request()
      .input('MessageID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT SenderID, ReceiverID, ProductID, Subject
        FROM Messages 
        WHERE MessageID = @MessageID 
          AND (SenderID = @UserID OR ReceiverID = @UserID)
      `);

    if (originalMessage.recordset.length === 0) {
      return res.error('error.notFound', 404);
    }

    const original = originalMessage.recordset[0];
    
    // Determine receiver (opposite of current user)
    const receiverId = original.SenderID === userId ? original.ReceiverID : original.SenderID;

    // Insert reply
    const result = await pool.request()
      .input('SenderID', sql.Int, userId)
      .input('ReceiverID', sql.Int, receiverId)
      .input('ProductID', sql.Int, original.ProductID || null)
      .input('Subject', sql.NVarChar(255), 'Re: ' + (original.Subject || ''))
      .input('MessageText', sql.NVarChar(sql.MAX), messageText)
      .input('ParentMessageID', sql.Int, id)
      .query(`
        INSERT INTO Messages (SenderID, ReceiverID, ProductID, Subject, MessageText, ParentMessageID)
        OUTPUT INSERTED.*
        VALUES (@SenderID, @ReceiverID, @ProductID, @Subject, @MessageText, @ParentMessageID)
      `);

    const reply = result.recordset[0];

    // Create notification for receiver
    await pool.request()
      .input('UserID', sql.Int, receiverId)
      .input('Title', sql.NVarChar(255), 'New reply received')
      .input('TitleOromoo', sql.NVarChar(255), 'Deebii haaraa argame')
      .input('Message', sql.NVarChar(sql.MAX), 'You have a new reply to your message')
      .input('MessageOromoo', sql.NVarChar(sql.MAX), 'Deebii haaraa ergaa keef argattan')
      .input('EntityID', sql.Int, reply.MessageID)
      .query(`
        INSERT INTO Notifications 
          (UserID, NotificationType, Title, TitleOromoo, Message, MessageOromoo, 
           RelatedEntityType, RelatedEntityID)
        VALUES 
          (@UserID, 'Message', @Title, @TitleOromoo, @Message, @MessageOromoo, 
           'Message', @EntityID)
      `);

    return res.success(reply, 'message.messageSent');
  } catch (error) {
    console.error('Error replying to message:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Mark message as read
 * PUT /api/messages/:id/read
 */
async function markAsRead(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('MessageID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        UPDATE Messages 
        SET IsRead = 1, ReadAt = GETDATE()
        WHERE MessageID = @MessageID 
          AND ReceiverID = @UserID 
          AND IsRead = 0
      `);

    if (result.rowsAffected[0] === 0) {
      return res.error('error.notFound', 404);
    }

    return res.success(null, 'message.markedAsRead');
  } catch (error) {
    console.error('Error marking message as read:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Mark all messages as read
 * PUT /api/messages/read-all
 */
async function markAllAsRead(req, res) {
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    await pool.request()
      .input('UserID', sql.Int, userId)
      .query(`
        UPDATE Messages 
        SET IsRead = 1, ReadAt = GETDATE()
        WHERE ReceiverID = @UserID AND IsRead = 0
      `);

    return res.success(null, 'message.allMarkedAsRead');
  } catch (error) {
    console.error('Error marking all as read:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Delete a message
 * DELETE /api/messages/:id
 */
async function deleteMessage(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Only sender can delete (soft delete - just for display purposes)
    // In production, consider soft delete flag instead of hard delete
    const result = await pool.request()
      .input('MessageID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        DELETE FROM Messages 
        WHERE MessageID = @MessageID 
          AND SenderID = @UserID
      `);

    if (result.rowsAffected[0] === 0) {
      return res.error('error.unauthorized', 403);
    }

    return res.success(null, 'message.deleted');
  } catch (error) {
    console.error('Error deleting message:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get contacts (users you've messaged with)
 * GET /api/messages/contacts
 */
async function getContacts(req, res) {
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT DISTINCT
          u.UserID,
          u.FirstName + ' ' + u.LastName AS Name,
          u.Email,
          (SELECT TOP 1 MessageText 
           FROM Messages 
           WHERE (SenderID = @UserID AND ReceiverID = u.UserID)
              OR (SenderID = u.UserID AND ReceiverID = @UserID)
           ORDER BY CreatedAt DESC) AS LastMessage,
          (SELECT TOP 1 CreatedAt 
           FROM Messages 
           WHERE (SenderID = @UserID AND ReceiverID = u.UserID)
              OR (SenderID = u.UserID AND ReceiverID = @UserID)
           ORDER BY CreatedAt DESC) AS LastMessageTime,
          (SELECT COUNT(*) 
           FROM Messages 
           WHERE SenderID = u.UserID 
             AND ReceiverID = @UserID 
             AND IsRead = 0) AS UnreadCount
        FROM Users u
        WHERE u.UserID != @UserID
          AND EXISTS (
            SELECT 1 FROM Messages 
            WHERE (SenderID = @UserID AND ReceiverID = u.UserID)
               OR (SenderID = u.UserID AND ReceiverID = @UserID)
          )
        ORDER BY LastMessageTime DESC
      `);

    return res.json({
      success: true,
      data: {
        contacts: result.recordset
      }
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return res.error('error.serverError', 500);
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
  getContacts
};
