require('dotenv').config();
const { getPool } = require('./config/db');

async function testAPI() {
  try {
    console.log('Testing Products API Query...\n');
    
    const pool = await getPool();
    console.log('✅ Database connected\n');
    
    // Test the exact query the API uses
    console.log('Running products query...\n');
    
    const result = await pool.request().query(`
      SELECT 
        p.ProductID,
        p.ProductName,
        p.Description,
        p.Price,
        p.StockQuantity,
        p.CategoryID,
        p.Condition,
        p.ImageURL,
        p.Rating,
        p.ReviewCount,
        p.SoldCount,
        p.IsActive,
        p.CreatedAt
      FROM Products p
      WHERE p.IsActive = 1
      ORDER BY p.CreatedAt DESC
    `);
    
    console.log('✅ Query successful!');
    console.log('Products found:', result.recordset.length);
    console.log('\nFirst product:');
    console.log(JSON.stringify(result.recordset[0], null, 2));
    
    if (result.recordset.length === 0) {
      console.log('\n⚠️  NO PRODUCTS IN DATABASE!');
      console.log('You need to add products to test.');
      console.log('\nQuick fix - Add a test product:');
      console.log(`
        INSERT INTO Products (ProductName, Description, Price, StockQuantity, 
                             SellerID, CategoryID, IsActive)
        VALUES ('Test Product', 'This is a test product', 100.00, 50, 
                1, 1, 1);
      `);
    }
    
  } catch (error) {
    console.log('❌ Error:', error.message);
    console.log('\nFull error:');
    console.error(error);
  } finally {
    process.exit(0);
  }
}

testAPI();
