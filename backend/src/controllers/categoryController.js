const { sql, getPool } = require('../config/db');

const LANGUAGES = ['en', 'om', 'am'];

async function listCategories(req, res) {
  const lang = LANGUAGES.includes(req.query.lang) ? req.query.lang : 'en';

  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('lang', sql.NVarChar(5), lang)
      .query(`
        SELECT c.CategoryID AS category_id,
               COALESCE(c.CategoryName, c.CategoryName) AS name
        FROM Categories c
        WHERE c.IsActive = 1 AND c.CategoryID <= 5
        ORDER BY c.CategoryID
      `);
    res.json({ categories: result.recordset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listCategories };