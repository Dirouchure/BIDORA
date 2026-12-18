/**
 * BIDORA Admin & Moderation Controller
 * Covers FR-012, FR-033, FR-079, FR-111, FR-113..FR-123, BR-013.
 */

const { sql, getPool } = require('../config/db');

async function logAdminAction(pool, adminId, actionType, entityType, entityId, description) {
  try {
    await pool
      .request()
      .input('AdminID', sql.Int, adminId)
      .input('ActionType', sql.NVarChar(50), actionType)
      .input('EntityType', sql.NVarChar(50), entityType || null)
      .input('EntityID', sql.Int, entityId || null)
      .input('Description', sql.NVarChar(sql.MAX), description || null)
      .query(`
        IF OBJECT_ID('Admin_Logs', 'U') IS NOT NULL
        INSERT INTO Admin_Logs (AdminID, ActionType, EntityType, EntityID, Description)
        VALUES (@AdminID, @ActionType, @EntityType, @EntityID, @Description)
      `);
  } catch (err) {
    console.warn('Admin log failed:', err.message);
  }
}

async function getStats(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM Users) AS totalUsers,
        (SELECT COUNT(*) FROM Users WHERE IsActive = 1) AS activeUsers,
        (SELECT COUNT(*) FROM Products WHERE IsActive = 1) AS activeProducts,
        (SELECT COUNT(*) FROM Products) AS totalProducts,
        (SELECT COUNT(*) FROM Orders) AS totalOrders,
        (SELECT ISNULL(SUM(TotalAmount), 0) FROM Orders WHERE OrderStatus <> 'Cancelled') AS totalOrderVolume,
        (SELECT COUNT(*) FROM Payments WHERE PaymentStatus = 'Completed') AS completedPayments,
        (SELECT ISNULL(SUM(Amount), 0) FROM Payments WHERE PaymentStatus = 'Completed') AS totalRevenue,
        (SELECT COUNT(*) FROM Auctions WHERE AuctionStatus = 'Active') AS activeAuctions,
        (SELECT COUNT(*) FROM Auctions) AS totalAuctions,
        (SELECT COUNT(*) FROM Reports WHERE ReportStatus = 'Pending') AS pendingReports
    `);
    res.json({ success: true, stats: r.recordset[0] });
  } catch (err) {
    console.error('admin getStats error:', err);
    res.status(500).json({ success: false, error: 'Failed to load statistics' });
  }
}

async function listUsers(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT u.UserID, u.FullName, u.Email, u.PhoneNumber, u.PreferredLanguage,
             u.IsActive, u.IsVerified, u.CreatedAt, u.LastLoginAt, r.RoleName
      FROM Users u
      LEFT JOIN Roles r ON u.RoleID = r.RoleID
      ORDER BY u.CreatedAt DESC, u.UserID DESC
    `);
    res.json({ success: true, users: r.recordset });
  } catch (err) {
    console.error('admin listUsers error:', err);
    res.status(500).json({ success: false, error: 'Failed to load users' });
  }
}

async function updateUserStatus(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid user ID' });
  if (id === req.user.UserID) return res.status(400).json({ success: false, error: 'You cannot deactivate your own account' });

  const isActive = req.body?.isActive ? 1 : 0;
  try {
    const pool = await getPool();
    const upd = await pool
      .request()
      .input('UserID', sql.Int, id)
      .input('IsActive', sql.Bit, isActive)
      .query('UPDATE Users SET IsActive = @IsActive, UpdatedAt = GETDATE() WHERE UserID = @UserID');

    if (upd.rowsAffected[0] === 0) return res.status(404).json({ success: false, error: 'User not found' });

    await logAdminAction(
      pool,
      req.user.UserID,
      isActive ? 'ACTIVATE_USER' : 'SUSPEND_USER',
      'User',
      id,
      `Set user ${id} IsActive=${isActive}`
    );

    res.json({ success: true, message: isActive ? 'User activated' : 'User suspended' });
  } catch (err) {
    console.error('admin updateUserStatus error:', err);
    res.status(500).json({ success: false, error: 'Failed to update user status' });
  }
}

async function listSellers(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT u.UserID, u.FullName, u.Email, u.PhoneNumber, u.IsActive,
             sp.SellerID, sp.BusinessName, sp.IsVerified, sp.VerificationStatus, sp.Rating
      FROM Users u
      INNER JOIN Roles r ON u.RoleID = r.RoleID
      LEFT JOIN Seller_Profiles sp ON sp.UserID = u.UserID
      WHERE r.RoleName = 'seller'
      ORDER BY u.CreatedAt DESC
    `);
    res.json({ success: true, sellers: r.recordset });
  } catch (err) {
    console.error('admin listSellers error:', err);
    res.status(500).json({ success: false, error: 'Failed to load sellers' });
  }
}

async function verifySeller(req, res) {
  const userId = parseInt(req.params.id, 10);
  if (!Number.isInteger(userId) || userId <= 0) return res.status(400).json({ success: false, error: 'Invalid user ID' });

  const isVerified = req.body?.isVerified !== false ? 1 : 0;
  const status = isVerified ? 'Verified' : 'Rejected';

  try {
    const pool = await getPool();
    const exists = await pool
      .request()
      .input('UserID', sql.Int, userId)
      .query('SELECT SellerID FROM Seller_Profiles WHERE UserID = @UserID');

    if (exists.recordset.length > 0) {
      await pool
        .request()
        .input('UserID', sql.Int, userId)
        .input('IsVerified', sql.Bit, isVerified)
        .input('Status', sql.NVarChar(20), status)
        .query('UPDATE Seller_Profiles SET IsVerified = @IsVerified, VerificationStatus = @Status, UpdatedAt = GETDATE() WHERE UserID = @UserID');
    } else {
      await pool
        .request()
        .input('UserID', sql.Int, userId)
        .input('IsVerified', sql.Bit, isVerified)
        .input('Status', sql.NVarChar(20), status)
        .query("INSERT INTO Seller_Profiles (UserID, BusinessName, IsVerified, VerificationStatus) VALUES (@UserID, 'Seller Store', @IsVerified, @Status)");
    }

    await pool
      .request()
      .input('UserID', sql.Int, userId)
      .input('IsVerified', sql.Bit, isVerified)
      .query('UPDATE Users SET IsVerified = @IsVerified, UpdatedAt = GETDATE() WHERE UserID = @UserID');

    await logAdminAction(pool, req.user.UserID, 'VERIFY_SELLER', 'User', userId, `Seller verification: ${status}`);
    res.json({ success: true, message: `Seller marked as ${status}` });
  } catch (err) {
    console.error('admin verifySeller error:', err);
    res.status(500).json({ success: false, error: 'Failed to update seller verification' });
  }
}

async function listAllProducts(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT p.ProductID, p.ProductName, p.Price, p.StockQuantity, p.Condition,
             p.IsActive, p.CreatedAt, c.CategoryName, u.FullName AS SellerName
      FROM Products p
      LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
      LEFT JOIN Users u ON p.SellerID = u.UserID
      ORDER BY p.CreatedAt DESC, p.ProductID DESC
    `);
    res.json({ success: true, products: r.recordset });
  } catch (err) {
    console.error('admin listAllProducts error:', err);
    res.status(500).json({ success: false, error: 'Failed to load products' });
  }
}

async function moderateProduct(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid product ID' });

  const isActive = req.body?.isActive ? 1 : 0;
  try {
    const pool = await getPool();
    const upd = await pool
      .request()
      .input('ProductID', sql.Int, id)
      .input('IsActive', sql.Bit, isActive)
      .query('UPDATE Products SET IsActive = @IsActive, UpdatedAt = GETDATE() WHERE ProductID = @ProductID');

    if (upd.rowsAffected[0] === 0) return res.status(404).json({ success: false, error: 'Product not found' });

    await logAdminAction(
      pool,
      req.user.UserID,
      isActive ? 'APPROVE_PRODUCT' : 'HIDE_PRODUCT',
      'Product',
      id,
      `Set product ${id} IsActive=${isActive}`
    );

    res.json({ success: true, message: isActive ? 'Product activated' : 'Product hidden' });
  } catch (err) {
    console.error('admin moderateProduct error:', err);
    res.status(500).json({ success: false, error: 'Failed to moderate product' });
  }
}

async function listAllOrders(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT o.*, b.FullName AS BuyerName, s.FullName AS SellerName
      FROM Orders o
      LEFT JOIN Users b ON o.BuyerID = b.UserID
      LEFT JOIN Users s ON o.SellerID = s.UserID
      ORDER BY o.CreatedAt DESC, o.OrderID DESC
    `);
    res.json({ success: true, orders: r.recordset });
  } catch (err) {
    console.error('admin listAllOrders error:', err);
    res.status(500).json({ success: false, error: 'Failed to load orders' });
  }
}

async function createReport(req, res) {
  const b = req.body || {};
  const reportType = String(b.reportType || 'Product').trim().slice(0, 50);
  const reportReason = String(b.reportReason || b.reason || '').trim();
  const productId = b.productId ? parseInt(b.productId, 10) : null;
  const reportedUserId = b.reportedUserId ? parseInt(b.reportedUserId, 10) : null;
  const auctionId = b.auctionId ? parseInt(b.auctionId, 10) : null;

  if (!reportReason) {
    return res.status(400).json({ success: false, error: 'Please describe the issue to report' });
  }

  try {
    const pool = await getPool();
    const ins = await pool
      .request()
      .input('ReporterID', sql.Int, req.user.UserID)
      .input('ReportedUserID', sql.Int, reportedUserId)
      .input('ProductID', sql.Int, productId)
      .input('AuctionID', sql.Int, auctionId)
      .input('ReportType', sql.NVarChar(50), reportType)
      .input('ReportReason', sql.NVarChar(sql.MAX), reportReason)
      .query(`
        INSERT INTO Reports (ReporterID, ReportedUserID, ProductID, AuctionID, ReportType, ReportReason)
        OUTPUT INSERTED.*
        VALUES (@ReporterID, @ReportedUserID, @ProductID, @AuctionID, @ReportType, @ReportReason)
      `);

    res.status(201).json({ success: true, message: 'Report submitted for review', report: ins.recordset[0] });
  } catch (err) {
    console.error('createReport error:', err);
    res.status(500).json({ success: false, error: 'Failed to submit report' });
  }
}

async function listReports(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT rp.*, u.FullName AS ReporterName, p.ProductName
      FROM Reports rp
      LEFT JOIN Users u ON rp.ReporterID = u.UserID
      LEFT JOIN Products p ON rp.ProductID = p.ProductID
      ORDER BY rp.CreatedAt DESC, rp.ReportID DESC
    `);
    res.json({ success: true, reports: r.recordset });
  } catch (err) {
    console.error('admin listReports error:', err);
    res.status(500).json({ success: false, error: 'Failed to load reports' });
  }
}

async function resolveReport(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ success: false, error: 'Invalid report ID' });

  const status = ['Resolved', 'Dismissed'].includes(req.body?.status) ? req.body.status : 'Resolved';
  const notes = req.body?.adminNotes ? String(req.body.adminNotes).trim() : null;

  try {
    const pool = await getPool();
    await pool
      .request()
      .input('ReportID', sql.Int, id)
      .input('Status', sql.NVarChar(20), status)
      .input('Notes', sql.NVarChar(sql.MAX), notes)
      .input('AdminID', sql.Int, req.user.UserID)
      .query(`
        UPDATE Reports
        SET ReportStatus = @Status, AdminNotes = @Notes, ResolvedBy = @AdminID, ResolvedAt = GETDATE()
        WHERE ReportID = @ReportID
      `);

    await logAdminAction(pool, req.user.UserID, 'RESOLVE_REPORT', 'Report', id, `Report ${id} -> ${status}`);
    res.json({ success: true, message: `Report ${status}` });
  } catch (err) {
    console.error('admin resolveReport error:', err);
    res.status(500).json({ success: false, error: 'Failed to update report' });
  }
}

async function listLogs(req, res) {
  try {
    const pool = await getPool();
    const r = await pool.request().query(`
      SELECT TOP 100 l.*, u.FullName AS AdminName
      FROM Admin_Logs l
      LEFT JOIN Users u ON l.AdminID = u.UserID
      ORDER BY l.CreatedAt DESC, l.LogID DESC
    `);
    res.json({ success: true, logs: r.recordset });
  } catch (err) {
    console.error('admin listLogs error:', err);
    res.status(500).json({ success: false, error: 'Failed to load admin logs' });
  }
}

module.exports = {
  getStats,
  listUsers,
  updateUserStatus,
  listSellers,
  verifySeller,
  listAllProducts,
  moderateProduct,
  listAllOrders,
  createReport,
  listReports,
  resolveReport,
  listLogs,
};
