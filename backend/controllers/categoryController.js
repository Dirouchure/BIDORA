const { sql, getPool } = require('../config/db');

const LANGUAGES = ['en', 'om', 'am'];

async function getCategoryColumns(pool) {
  const colsResult = await pool.request().query(`
    SELECT COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'Categories'
  `);
  return new Set(colsResult.recordset.map((r) => r.COLUMN_NAME));
}

async function listCategories(req, res) {
  const headerLang = req.headers['accept-language']?.split(',')[0]?.trim()?.slice(0, 2);
  const requestedLang = req.query.lang || req.lang || headerLang || 'en';
  const lang = LANGUAGES.includes(requestedLang) ? requestedLang : 'en';
  const includeInactive = req.query.includeInactive === 'true';

  try {
    const pool = await getPool();
    const colSet = await getCategoryColumns(pool);

    if (colSet.has('CategoryID') && colSet.has('CategoryName')) {
      const hasOromoo = colSet.has('CategoryNameOromoo');
      const hasAmharic = colSet.has('CategoryNameAmharic');
      const hasIsActive = colSet.has('IsActive');
      const hasDisplayOrder = colSet.has('DisplayOrder');
      const hasDescription = colSet.has('Description');

      const result = await pool.request().query(`
        SELECT
          CategoryID,
          CategoryName
          ${hasOromoo ? ', CategoryNameOromoo' : ''}
          ${hasAmharic ? ', CategoryNameAmharic' : ''}
          ${hasDescription ? ', Description' : ''}
          ${hasIsActive ? ', IsActive' : ''}
        FROM Categories
        ${hasIsActive && !includeInactive ? 'WHERE IsActive = 1' : ''}
        ORDER BY ${hasDisplayOrder ? 'DisplayOrder ASC, CategoryID ASC' : 'CategoryID ASC'}
      `);

      const categories = result.recordset.map((row) => {
        let localizedName = row.CategoryName;
        if (lang === 'om' && row.CategoryNameOromoo) localizedName = row.CategoryNameOromoo;
        if (lang === 'am' && row.CategoryNameAmharic) localizedName = row.CategoryNameAmharic;

        return {
          id: row.CategoryID,
          CategoryID: row.CategoryID,
          name: localizedName,
          CategoryName: row.CategoryName,
          CategoryNameOromoo: row.CategoryNameOromoo || null,
          CategoryNameAmharic: row.CategoryNameAmharic || null,
          Description: row.Description || null,
          IsActive: row.IsActive !== undefined ? row.IsActive : true,
        };
      });

      return res.json({ success: true, categories });
    }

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

    const categories = result.recordset.map((row) => ({
      id: row.category_id,
      CategoryID: row.category_id,
      name: row.name,
      CategoryName: row.name,
    }));

    res.json({ success: true, categories });
  } catch (err) {
    console.error('Error listing categories:', err);
    res.status(500).json({ success: false, error: 'Failed to load categories' });
  }
}

async function createCategory(req, res) {
  const { CategoryName, categoryName, CategoryNameOromoo, CategoryNameAmharic, Description } = req.body || {};
  const name = (CategoryName || categoryName || '').trim();
  if (!name) return res.status(400).json({ error: 'Category name is required' });

  try {
    const pool = await getPool();
    const colSet = await getCategoryColumns(pool);
    const cols = ['CategoryName'];
    const vals = ['@name'];
    const r = pool.request().input('name', sql.NVarChar(100), name);

    if (colSet.has('CategoryNameOromoo')) {
      cols.push('CategoryNameOromoo');
      vals.push('@om');
      r.input('om', sql.NVarChar(100), CategoryNameOromoo?.trim() || name);
    }
    if (colSet.has('CategoryNameAmharic')) {
      cols.push('CategoryNameAmharic');
      vals.push('@am');
      r.input('am', sql.NVarChar(100), CategoryNameAmharic?.trim() || name);
    }
    if (colSet.has('Description')) {
      cols.push('Description');
      vals.push('@desc');
      r.input('desc', sql.NVarChar(500), Description?.trim() || null);
    }

    const inserted = await r.query(`
      INSERT INTO Categories (${cols.join(', ')})
      OUTPUT INSERTED.*
      VALUES (${vals.join(', ')})
    `);

    res.status(201).json({ success: true, category: inserted.recordset[0] });
  } catch (err) {
    console.error('createCategory error:', err);
    if (err.number === 2601 || err.number === 2627) {
      return res.status(409).json({ error: 'Category already exists' });
    }
    res.status(500).json({ error: 'Failed to create category' });
  }
}

async function updateCategory(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID' });

  const { CategoryName, CategoryNameOromoo, CategoryNameAmharic, Description, IsActive } = req.body || {};
  try {
    const pool = await getPool();
    const colSet = await getCategoryColumns(pool);
    const sets = [];
    const r = pool.request().input('id', sql.Int, id);

    if (CategoryName !== undefined) {
      r.input('name', sql.NVarChar(100), String(CategoryName).trim());
      sets.push('CategoryName = @name');
    }
    if (CategoryNameOromoo !== undefined && colSet.has('CategoryNameOromoo')) {
      r.input('om', sql.NVarChar(100), String(CategoryNameOromoo).trim());
      sets.push('CategoryNameOromoo = @om');
    }
    if (CategoryNameAmharic !== undefined && colSet.has('CategoryNameAmharic')) {
      r.input('am', sql.NVarChar(100), String(CategoryNameAmharic).trim());
      sets.push('CategoryNameAmharic = @am');
    }
    if (Description !== undefined && colSet.has('Description')) {
      r.input('desc', sql.NVarChar(500), String(Description).trim());
      sets.push('Description = @desc');
    }
    if (IsActive !== undefined && colSet.has('IsActive')) {
      r.input('active', sql.Bit, IsActive ? 1 : 0);
      sets.push('IsActive = @active');
    }
    if (sets.length === 0) return res.status(400).json({ error: 'Nothing to update' });

    const upd = await r.query(`UPDATE Categories SET ${sets.join(', ')} WHERE CategoryID = @id`);
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Category not found' });

    res.json({ success: true, message: 'Category updated' });
  } catch (err) {
    console.error('updateCategory error:', err);
    res.status(500).json({ error: 'Failed to update category' });
  }
}

async function deleteCategory(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid category ID' });

  try {
    const pool = await getPool();
    const upd = await pool
      .request()
      .input('id', sql.Int, id)
      .query('UPDATE Categories SET IsActive = 0 WHERE CategoryID = @id');
    if (upd.rowsAffected[0] === 0) return res.status(404).json({ error: 'Category not found' });

    res.json({ success: true, message: 'Category deactivated' });
  } catch (err) {
    console.error('deleteCategory error:', err);
    res.status(500).json({ error: 'Failed to deactivate category' });
  }
}

module.exports = { listCategories, createCategory, updateCategory, deleteCategory };
