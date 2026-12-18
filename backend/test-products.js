require('dotenv').config();
const { getPool } = require('./config/db');

async function testProducts() {
  try {
    console.log('Connecting to database...');
    const pool = await getPool();
    
    // Check if Products table exists
    console.log('\n1. Checking if Products table exists...');
    const tableCheck = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME = 'Products'
    `);
    
    if (tableCheck.recordset.length === 0) {
      console.error('❌ Products table does NOT exist!');
      console.log('\nPlease run the database setup scripts:');
      console.log('1. database/SETUP_DATABASE_COMPLETE.sql');
      console.log('2. database/ADD_SAMPLE_PRODUCTS.sql');
      return;
    }
    
    console.log('✓ Products table exists');
    
    // Check table structure
    console.log('\n2. Checking Products table columns...');
    const columns = await pool.request().query(`
      SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Products' 
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Columns found:');
    columns.recordset.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME} (${col.DATA_TYPE})`);
    });
    
    // Check for required columns
    const columnNames = columns.recordset.map(c => c.COLUMN_NAME);
    const requiredColumns = [
      'ProductID', 'ProductName', 'Description', 'Price', 
      'StockQuantity', 'CategoryID', 'SellerID', 'IsActive'
    ];
    
    const missingColumns = requiredColumns.filter(col => !columnNames.includes(col));
    if (missingColumns.length > 0) {
      console.error('\n❌ Missing required columns:', missingColumns.join(', '));
      return;
    }
    
    console.log('\n✓ All required columns exist');
    
    // Check product count
    console.log('\n3. Checking product count...');
    const countResult = await pool.request().query(`
      SELECT 
        COUNT(*) as Total,
        SUM(CASE WHEN IsActive = 1 THEN 1 ELSE 0 END) as Active,
        SUM(CASE WHEN IsActive = 0 THEN 1 ELSE 0 END) as Inactive
      FROM Products
    `);
    
    const counts = countResult.recordset[0];
    console.log(`Total products: ${counts.Total}`);
    console.log(`Active products: ${counts.Active}`);
    console.log(`Inactive products: ${counts.Inactive}`);
    
    if (counts.Total === 0) {
      console.log('\n⚠️  No products in database!');
      console.log('Please run: database/ADD_SAMPLE_PRODUCTS.sql');
      return;
    }
    
    // Show sample products
    console.log('\n4. Sample active products:');
    const products = await pool.request().query(`
      SELECT TOP 5 
        ProductID, ProductName, Price, StockQuantity, IsActive
      FROM Products 
      WHERE IsActive = 1
      ORDER BY CreatedAt DESC
    `);
    
    if (products.recordset.length === 0) {
      console.log('❌ No active products found!');
    } else {
      products.recordset.forEach(p => {
        console.log(`  - [${p.ProductID}] ${p.ProductName} - $${p.Price} (Stock: ${p.StockQuantity})`);
      });
    }
    
    console.log('\n✅ Database check complete!');
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
    console.error('\nFull error:', error);
  } finally {
    process.exit(0);
  }
}

testProducts();
