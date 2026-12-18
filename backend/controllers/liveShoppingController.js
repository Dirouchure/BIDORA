/**
 * BIDORA Live Shopping Controller
 * Handles live shopping session creation and management
 */

const { getPool } = require('../config/db');
const sql = require('mssql');

/**
 * Create a live shopping session
 * POST /api/live-shopping
 */
async function createLiveSession(req, res) {
  const {
    title,
    titleOromoo,
    description,
    descriptionOromoo,
    scheduledStartTime,
    streamURL,
    thumbnailURL,
    productIds
  } = req.body;

  const userId = req.user.userId;
  const startTime = new Date(scheduledStartTime);

  if (!title || !String(title).trim() || Number.isNaN(startTime.getTime()) || startTime < new Date()) {
    return res.error('liveShopping.invalidStartTime', 400);
  }

  try {
    const pool = await getPool();

    // Get seller ID and verify
    let sellerResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT SellerID, IsVerified FROM Seller_Profiles WHERE UserID = @UserID');

    if (sellerResult.recordset.length === 0) {
      await pool.request()
        .input('UserID', sql.Int, userId)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM Seller_Profiles WITH (UPDLOCK, HOLDLOCK) WHERE UserID = @UserID)
          BEGIN
            INSERT INTO Seller_Profiles (UserID, BusinessName, IsVerified, VerificationStatus)
            SELECT UserID, CONCAT(FullName, '''s Store'), 1, 'Verified'
            FROM Users
            WHERE UserID = @UserID
          END
        `);

      sellerResult = await pool.request()
        .input('UserID', sql.Int, userId)
        .query('SELECT SellerID, IsVerified FROM Seller_Profiles WHERE UserID = @UserID');
    }

    if (sellerResult.recordset.length === 0) {
      return res.error('seller.becomeSeller', 403);
    }

    const seller = sellerResult.recordset[0];
    if (!seller.IsVerified) {
      return res.error('seller.pendingVerification', 403);
    }

    // Create live session
    const result = await pool.request()
      .input('SellerID', sql.Int, seller.SellerID)
      .input('SessionTitle', sql.NVarChar(255), String(title).trim())
      .input('SessionTitleOromoo', sql.NVarChar(255), titleOromoo || null)
      .input('Description', sql.NVarChar(sql.MAX), description || null)
      .input('DescriptionOromoo', sql.NVarChar(sql.MAX), descriptionOromoo || null)
      .input('ScheduledStartTime', sql.DateTime2, scheduledStartTime)
      .input('StreamURL', sql.NVarChar(500), streamURL || null)
      .input('ThumbnailURL', sql.NVarChar(500), thumbnailURL || null)
      .query(`
        INSERT INTO Live_Sessions 
          (SellerID, SessionTitle, SessionTitleOromoo, Description, DescriptionOromoo, 
           ScheduledStartTime, StreamURL, ThumbnailURL, SessionStatus)
        OUTPUT INSERTED.*
        VALUES 
          (@SellerID, @SessionTitle, @SessionTitleOromoo, @Description, @DescriptionOromoo,
           @ScheduledStartTime, @StreamURL, @ThumbnailURL, 'Scheduled')
      `);

    const session = result.recordset[0];

    // Add products to session if provided
    if (productIds && productIds.length > 0) {
      for (let i = 0; i < productIds.length; i++) {
        const productId = productIds[i];
        
        // Verify product belongs to seller
        const productCheck = await pool.request()
          .input('ProductID', sql.Int, productId)
          .input('SellerID', sql.Int, userId)
          .query(`
            SELECT ProductID FROM Products
            WHERE ProductID = @ProductID AND SellerID = @SellerID AND IsActive = 1
          `);

        if (productCheck.recordset.length > 0) {
          await pool.request()
            .input('SessionID', sql.Int, session.SessionID)
            .input('ProductID', sql.Int, productId)
            .input('DisplayOrder', sql.Int, i)
            .query(`
              INSERT INTO Live_Session_Products (SessionID, ProductID, DisplayOrder)
              VALUES (@SessionID, @ProductID, @DisplayOrder)
            `);
        }
      }
    }

    return res.success(
      req.transformBilingual(session),
      'liveShopping.sessionCreated'
    );
  } catch (error) {
    console.error('Error creating live session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get scheduled and live sessions
 * GET /api/live-shopping/sessions
 */
async function getLiveSessions(req, res) {
  const status = req.query.status || 'all';
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    let statusFilter = '';
    if (status === 'live') {
      statusFilter = "AND ls.SessionStatus = 'Live'";
    } else if (status === 'scheduled' || status === 'upcoming') {
      statusFilter = "AND ls.SessionStatus = 'Scheduled'";
    } else if (status === 'ended') {
      statusFilter = "AND ls.SessionStatus = 'Ended'";
    }

    const result = await pool.request()
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, limit)
      .query(`
        SELECT 
          ls.SessionID,
          ls.SessionTitle AS Title,
          ls.SessionTitleOromoo AS TitleOromoo,
          ls.Description,
          ls.DescriptionOromoo,
          ls.ThumbnailURL,
          ls.ScheduledStartTime,
          ls.ActualStartTime,
          ls.SessionStatus,
          (SELECT COUNT(*) FROM Live_Session_Viewers v
           WHERE v.SessionID = ls.SessionID
             AND v.LastSeenAt >= DATEADD(SECOND, -45, GETDATE())) AS ViewerCount,
          ls.PeakViewers AS PeakViewerCount,
          s.SellerID,
          s.BusinessName AS SellerName,
          s.BusinessNameOromoo,
          s.Rating AS SellerRating,
          s.City,
          (SELECT COUNT(*) FROM Live_Session_Products WHERE SessionID = ls.SessionID) AS ProductCount,
          CASE 
            WHEN ls.SessionStatus = 'Live' THEN 1
            WHEN ls.SessionStatus = 'Scheduled' AND ls.ScheduledStartTime <= DATEADD(HOUR, 1, GETDATE()) THEN 2
            ELSE 3
          END AS SortPriority
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionStatus <> 'Cancelled' ${statusFilter}
        ORDER BY SortPriority, ls.ScheduledStartTime ASC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countQuery = `
      SELECT COUNT(*) AS Total
      FROM Live_Sessions ls
      WHERE ls.SessionStatus <> 'Cancelled' ${statusFilter}
    `;
    const countResult = await pool.request().query(countQuery);
    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        sessions: req.transformBilingual(result.recordset),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching live sessions:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get session details
 * GET /api/live-shopping/:id
 */
async function getSessionById(req, res) {
  const { id } = req.params;

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('SessionID', sql.Int, id)
      .query(`
        SELECT 
          ls.*,
          ls.SessionTitle AS Title,
          ls.SessionTitleOromoo AS TitleOromoo,
          (SELECT COUNT(*) FROM Live_Session_Viewers v
           WHERE v.SessionID = ls.SessionID
             AND v.LastSeenAt >= DATEADD(SECOND, -45, GETDATE())) AS ViewerCount,
          ls.PeakViewers AS PeakViewerCount,
          s.SellerID,
          s.BusinessName,
          s.BusinessNameOromoo,
          s.BusinessDescription,
          s.BusinessDescriptionOromoo,
          s.Rating AS SellerRating,
          s.City,
          s.Region
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionID = @SessionID
      `);

    if (result.recordset.length === 0) {
      return res.error('liveShopping.sessionNotFound', 404);
    }

    const session = result.recordset[0];

    // Get products in this session
    const productsResult = await pool.request()
      .input('SessionID', sql.Int, id)
      .query(`
        SELECT 
          lsp.SessionProductID,
          lsp.DisplayOrder,
          lsp.SpecialPrice,
          lsp.IsCurrentlyShowcased AS IsHighlighted,
          p.ProductID,
          p.ProductName,
          p.ProductNameOromoo,
          p.Description,
          p.DescriptionOromoo,
          p.Price,
          p.StockQuantity,
          p.Rating,
          (SELECT TOP 1 ImageURL FROM Product_Images WHERE ProductID = p.ProductID AND IsPrimary = 1) AS PrimaryImage
        FROM Live_Session_Products lsp
        INNER JOIN Products p ON lsp.ProductID = p.ProductID
        WHERE lsp.SessionID = @SessionID
        ORDER BY lsp.DisplayOrder
      `);

    session.products = req.transformBilingual(productsResult.recordset);

    return res.json({
      success: true,
      data: req.transformBilingual(session)
    });
  } catch (error) {
    console.error('Error fetching session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Start a live session
 * POST /api/live-shopping/:id/start
 */
async function startLiveSession(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership
    const sessionCheck = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ls.SessionID, ls.SessionStatus, ls.StreamURL
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionID = @SessionID AND s.UserID = @UserID
      `);

    if (sessionCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const session = sessionCheck.recordset[0];

    if (session.SessionStatus === 'Live') {
      return res.error('liveShopping.alreadyLive', 400);
    }

    if (session.SessionStatus === 'Ended') {
      return res.error('liveShopping.sessionEnded', 400);
    }

    // Start the session
    await pool.request()
      .input('SessionID', sql.Int, id)
      .query(`
        DELETE FROM Live_Session_Viewers WHERE SessionID = @SessionID;
        UPDATE Live_Sessions 
        SET SessionStatus = 'Live',
            CurrentViewers = 0,
            ActualStartTime = GETDATE(),
            UpdatedAt = GETDATE()
        WHERE SessionID = @SessionID
      `);

    // Send notifications to followers (if follower system exists)
    // For now, we'll skip this or implement basic notification

    return res.success(
      { sessionId: id, status: 'Live' },
      'liveShopping.sessionStarted'
    );
  } catch (error) {
    console.error('Error starting live session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * End a live session
 * POST /api/live-shopping/:id/end
 */
async function endLiveSession(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership
    const sessionCheck = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ls.SessionID, ls.SessionStatus, ls.CurrentViewers AS ViewerCount
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionID = @SessionID AND s.UserID = @UserID
      `);

    if (sessionCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const session = sessionCheck.recordset[0];

    if (session.SessionStatus !== 'Live') {
      return res.error('liveShopping.notLive', 400);
    }

    // End the session
    await pool.request()
      .input('SessionID', sql.Int, id)
      .query(`
        UPDATE Live_Sessions 
        SET SessionStatus = 'Ended',
            EndTime = GETDATE(),
            PeakViewers = CASE
              WHEN CurrentViewers > PeakViewers THEN CurrentViewers
              ELSE PeakViewers
            END,
            CurrentViewers = 0,
            UpdatedAt = GETDATE()
        WHERE SessionID = @SessionID
        DELETE FROM Live_Session_Viewers WHERE SessionID = @SessionID;
      `);

    return res.success(
      { sessionId: id, status: 'Ended' },
      'liveShopping.sessionEnded'
    );
  } catch (error) {
    console.error('Error ending live session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Update viewer count
 * POST /api/live-shopping/:id/viewers
 */
async function updateViewerCount(req, res) {
  const { id } = req.params;
  const { action, viewerId } = req.body;

  if (!['join', 'leave'].includes(action) ||
      typeof viewerId !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(viewerId)) {
    return res.error('error.invalidInput', 400);
  }

  try {
    const pool = await getPool();

    const result = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('ViewerID', sql.UniqueIdentifier, viewerId)
      .input('Action', sql.VarChar(5), action)
      .query(`
        SET XACT_ABORT ON;
        BEGIN TRANSACTION;

        DECLARE @SessionStatus NVARCHAR(20);
        SELECT @SessionStatus = SessionStatus
        FROM Live_Sessions WITH (UPDLOCK, ROWLOCK)
        WHERE SessionID = @SessionID;

        IF @SessionStatus IS NULL
        BEGIN
          ROLLBACK TRANSACTION;
          SELECT CAST(0 AS bit) AS SessionFound, 0 AS ViewerCount;
          RETURN;
        END;

        IF @Action = 'join' AND @SessionStatus = 'Live'
        BEGIN
          IF EXISTS (
            SELECT 1 FROM Live_Session_Viewers
            WHERE SessionID = @SessionID AND ViewerID = @ViewerID
          )
          BEGIN
            UPDATE Live_Session_Viewers
            SET LastSeenAt = GETDATE()
            WHERE SessionID = @SessionID AND ViewerID = @ViewerID;
          END
          ELSE
          BEGIN
            INSERT INTO Live_Session_Viewers (SessionID, ViewerID)
            VALUES (@SessionID, @ViewerID);

            UPDATE Live_Sessions
            SET TotalViews = TotalViews + 1
            WHERE SessionID = @SessionID;
          END;
        END
        ELSE IF @Action = 'leave'
        BEGIN
          DELETE FROM Live_Session_Viewers
          WHERE SessionID = @SessionID AND ViewerID = @ViewerID;
        END;

        DELETE FROM Live_Session_Viewers
        WHERE SessionID = @SessionID
          AND LastSeenAt < DATEADD(SECOND, -45, GETDATE());

        UPDATE Live_Sessions
        SET CurrentViewers = CASE
              WHEN @SessionStatus = 'Live' THEN (
                SELECT COUNT(*) FROM Live_Session_Viewers
                WHERE SessionID = @SessionID
                  AND LastSeenAt >= DATEADD(SECOND, -45, GETDATE())
              )
              ELSE 0
            END,
            PeakViewers = CASE
              WHEN @SessionStatus = 'Live' AND (
                SELECT COUNT(*) FROM Live_Session_Viewers
                WHERE SessionID = @SessionID
                  AND LastSeenAt >= DATEADD(SECOND, -45, GETDATE())
              ) > PeakViewers
              THEN (
                SELECT COUNT(*) FROM Live_Session_Viewers
                WHERE SessionID = @SessionID
                  AND LastSeenAt >= DATEADD(SECOND, -45, GETDATE())
              )
              ELSE PeakViewers
            END,
            UpdatedAt = GETDATE()
        WHERE SessionID = @SessionID;

        COMMIT TRANSACTION;

        SELECT CAST(1 AS bit) AS SessionFound, CurrentViewers AS ViewerCount
        FROM Live_Sessions
        WHERE SessionID = @SessionID;
      `);

    const presence = result.recordset[0];
    if (!presence || !presence.SessionFound) {
      return res.error('liveShopping.sessionNotFound', 404);
    }

    return res.json({
      success: true,
      data: { viewerCount: presence.ViewerCount }
    });
  } catch (error) {
    console.error('Error updating viewer count:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Add product to live session
 * POST /api/live-shopping/:id/products
 */
async function addProductToSession(req, res) {
  const { id } = req.params;
  const { productId, specialPrice, isHighlighted } = req.body;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership and product
    const check = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('ProductID', sql.Int, productId)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ls.SessionID, p.ProductID
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        INNER JOIN Products p ON p.ProductID = @ProductID AND p.SellerID = s.UserID AND p.IsActive = 1
        WHERE ls.SessionID = @SessionID AND s.UserID = @UserID
      `);

    if (check.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    // Check if product already in session
    const existingCheck = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('ProductID', sql.Int, productId)
      .query('SELECT SessionProductID FROM Live_Session_Products WHERE SessionID = @SessionID AND ProductID = @ProductID');

    if (existingCheck.recordset.length > 0) {
      return res.error('liveShopping.productAlreadyAdded', 400);
    }

    // Get max display order
    const maxOrderResult = await pool.request()
      .input('SessionID', sql.Int, id)
      .query('SELECT ISNULL(MAX(DisplayOrder), -1) + 1 AS NextOrder FROM Live_Session_Products WHERE SessionID = @SessionID');

    const nextOrder = maxOrderResult.recordset[0].NextOrder;

    // Add product
    await pool.request()
      .input('SessionID', sql.Int, id)
      .input('ProductID', sql.Int, productId)
      .input('DisplayOrder', sql.Int, nextOrder)
      .input('SpecialPrice', sql.Decimal(18, 2), specialPrice || null)
      .input('IsCurrentlyShowcased', sql.Bit, isHighlighted || false)
      .query(`
      INSERT INTO Live_Session_Products (SessionID, ProductID, DisplayOrder, SpecialPrice, IsCurrentlyShowcased)
      VALUES (@SessionID, @ProductID, @DisplayOrder, @SpecialPrice, @IsCurrentlyShowcased)
      `);

    return res.success(null, 'liveShopping.productAdded');
  } catch (error) {
    console.error('Error adding product to session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Remove product from live session
 * DELETE /api/live-shopping/:id/products/:productId
 */
async function removeProductFromSession(req, res) {
  const { id, productId } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership
    const sessionCheck = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ls.SessionID
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionID = @SessionID AND s.UserID = @UserID
      `);

    if (sessionCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    // Remove product
    await pool.request()
      .input('SessionID', sql.Int, id)
      .input('ProductID', sql.Int, productId)
      .query('DELETE FROM Live_Session_Products WHERE SessionID = @SessionID AND ProductID = @ProductID');

    return res.success(null, 'liveShopping.productRemoved');
  } catch (error) {
    console.error('Error removing product from session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Get seller's live sessions
 * GET /api/live-shopping/my-sessions
 */
async function getSellerSessions(req, res) {
  const userId = req.user.userId;
  const status = req.query.status || 'all';
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const offset = (page - 1) * limit;

  try {
    const pool = await getPool();

    // Get seller ID
    const sellerResult = await pool.request()
      .input('UserID', sql.Int, userId)
      .query('SELECT SellerID FROM Seller_Profiles WHERE UserID = @UserID');

    if (sellerResult.recordset.length === 0) {
      return res.error('seller.becomeSeller', 403);
    }

    const sellerId = sellerResult.recordset[0].SellerID;

    let statusFilter = '';
    if (status === 'scheduled') {
      statusFilter = "AND SessionStatus = 'Scheduled'";
    } else if (status === 'live') {
      statusFilter = "AND SessionStatus = 'Live'";
    } else if (status === 'ended') {
      statusFilter = "AND SessionStatus = 'Ended'";
    }

    const result = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .input('Offset', sql.Int, offset)
      .input('Limit', sql.Int, limit)
      .query(`
        SELECT 
          ls.SessionID,
          ls.SessionTitle AS Title,
          ls.SessionTitleOromoo AS TitleOromoo,
          ls.ScheduledStartTime,
          ls.ActualStartTime,
          ls.EndTime,
          ls.SessionStatus,
          (SELECT COUNT(*) FROM Live_Session_Viewers v
           WHERE v.SessionID = ls.SessionID
             AND v.LastSeenAt >= DATEADD(SECOND, -45, GETDATE())) AS ViewerCount,
          ls.PeakViewers AS PeakViewerCount,
          ls.TotalViews,
          ls.StreamURL,
          (SELECT COUNT(*) FROM Live_Session_Products WHERE SessionID = ls.SessionID) AS ProductCount
        FROM Live_Sessions ls
        WHERE ls.SellerID = @SellerID ${statusFilter}
        ORDER BY CreatedAt DESC
        OFFSET @Offset ROWS FETCH NEXT @Limit ROWS ONLY
      `);

    const countResult = await pool.request()
      .input('SellerID', sql.Int, sellerId)
      .query(`SELECT COUNT(*) AS Total FROM Live_Sessions WHERE SellerID = @SellerID ${statusFilter}`);

    const total = countResult.recordset[0].Total;

    return res.json({
      success: true,
      data: {
        sessions: req.transformBilingual(result.recordset),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    console.error('Error fetching seller sessions:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Update live session details
 * PUT /api/live-shopping/:id
 */
async function updateLiveSession(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;
  const {
    title,
    titleOromoo,
    description,
    descriptionOromoo,
    thumbnailURL,
    scheduledStartTime,
    streamURL
  } = req.body;

  try {
    const pool = await getPool();

    // Verify ownership
    const sessionCheck = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ls.SessionID, ls.SessionStatus
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionID = @SessionID AND s.UserID = @UserID
      `);

    if (sessionCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const session = sessionCheck.recordset[0];

    // Can only edit scheduled sessions
    if (session.SessionStatus !== 'Scheduled') {
      return res.error('liveShopping.cannotEdit', 400);
    }

    // Build update query
    let updateFields = [];
    const request = pool.request().input('SessionID', sql.Int, id);

    if (title !== undefined) {
      updateFields.push('SessionTitle = @SessionTitle');
      request.input('SessionTitle', sql.NVarChar(255), title);
    }
    if (titleOromoo !== undefined) {
      updateFields.push('SessionTitleOromoo = @SessionTitleOromoo');
      request.input('SessionTitleOromoo', sql.NVarChar(255), titleOromoo);
    }
    if (description !== undefined) {
      updateFields.push('Description = @Description');
      request.input('Description', sql.NVarChar(sql.MAX), description);
    }
    if (descriptionOromoo !== undefined) {
      updateFields.push('DescriptionOromoo = @DescriptionOromoo');
      request.input('DescriptionOromoo', sql.NVarChar(sql.MAX), descriptionOromoo);
    }
    if (thumbnailURL !== undefined) {
      updateFields.push('ThumbnailURL = @ThumbnailURL');
      request.input('ThumbnailURL', sql.NVarChar(500), thumbnailURL);
    }
    if (scheduledStartTime !== undefined) {
      updateFields.push('ScheduledStartTime = @ScheduledStartTime');
      request.input('ScheduledStartTime', sql.DateTime2, scheduledStartTime);
    }
    if (streamURL !== undefined) {
      updateFields.push('StreamURL = @StreamURL');
      request.input('StreamURL', sql.NVarChar(500), streamURL);
    }

    if (updateFields.length === 0) {
      return res.error('validation.required', 400);
    }

    updateFields.push('UpdatedAt = GETDATE()');

    await request.query(`
      UPDATE Live_Sessions 
      SET ${updateFields.join(', ')}
      WHERE SessionID = @SessionID
    `);

    return res.success(null, 'liveShopping.sessionUpdated');
  } catch (error) {
    console.error('Error updating live session:', error);
    return res.error('error.serverError', 500);
  }
}

/**
 * Delete/Cancel live session
 * DELETE /api/live-shopping/:id
 */
async function deleteLiveSession(req, res) {
  const { id } = req.params;
  const userId = req.user.userId;

  try {
    const pool = await getPool();

    // Verify ownership
    const sessionCheck = await pool.request()
      .input('SessionID', sql.Int, id)
      .input('UserID', sql.Int, userId)
      .query(`
        SELECT ls.SessionID, ls.SessionStatus
        FROM Live_Sessions ls
        INNER JOIN Seller_Profiles s ON ls.SellerID = s.SellerID
        WHERE ls.SessionID = @SessionID AND s.UserID = @UserID
      `);

    if (sessionCheck.recordset.length === 0) {
      return res.error('error.unauthorized', 403);
    }

    const session = sessionCheck.recordset[0];

    // Can only delete scheduled sessions
    if (session.SessionStatus !== 'Scheduled') {
      return res.error('liveShopping.cannotDelete', 400);
    }

    // Update status to Cancelled instead of deleting
    await pool.request()
      .input('SessionID', sql.Int, id)
      .query("UPDATE Live_Sessions SET SessionStatus = 'Cancelled', UpdatedAt = GETDATE() WHERE SessionID = @SessionID");

    return res.success(null, 'liveShopping.sessionCancelled');
  } catch (error) {
    console.error('Error deleting live session:', error);
    return res.error('error.serverError', 500);
  }
}

module.exports = {
  createLiveSession,
  getLiveSessions,
  getSessionById,
  startLiveSession,
  endLiveSession,
  updateViewerCount,
  addProductToSession,
  removeProductFromSession,
  getSellerSessions,
  updateLiveSession,
  deleteLiveSession
};
