require('dotenv').config();
const { getPool } = require('./config/db');

async function test() {
  try {
    console.log('Testing products...');
    const pool = await getPool();
    
    const result = await pool.request().query(`
      SELECT TOP 5 ProductID, ProductName, Price, IsActive 
      FROM Products 
      WHERE IsActive = 1
    `);
    
    console.log('SUCCESS! Found', result.recordset.length, 'products');
    
  } catch (error) {
    console.log('ERROR:', error.message);
  }
  process.exit(0);
}

test();
