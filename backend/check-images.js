require('dotenv').config();
const { getPool } = require('./config/db');

async function checkImages() {
  try {
    const pool = await getPool();
    const result = await pool.request()
      .query('SELECT TOP 5 ProductID, ProductName, ImageURL FROM Products');
    
    console.log('=== PRODUCTS IN DATABASE ===\n');
    result.recordset.forEach(p => {
      console.log(`ID: ${p.ProductID}`);
      console.log(`Name: ${p.ProductName}`);
      console.log(`Image: ${p.ImageURL || 'NO IMAGE'}`);
      console.log('---');
    });
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

checkImages();
