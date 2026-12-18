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
        SELECT c.category_id,
               COALESCE(t.name, e.name) AS name
        FROM Categories c
        LEFT JOIN Category_Translations t
               ON t.category_id = c.category_id AND t.language = @lang
        LEFT JOIN Category_Translations e
               ON e.category_id = c.category_id AND e.language = 'en'
        WHERE c.is_active = 1
        ORDER BY c.category_id
      `);
    res.json({ categories: result.recordset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
}

module.exports = { listCategories };