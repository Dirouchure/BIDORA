require('dotenv').config();
const { getPool } = require('./config/db');

async function test() {
  try {
    console.log('\n=== Testing Products Query ===\n');
    
    const pool = await getPool();
    console.log('✅ Connected to database\n');
    
    // Test simple query
    console.log('Running query...\n');
    const result = await pool.request().query(`
      SELECT 
        ProductID,
        ProductName,
        Description,
        Price,
        StockQuantity,
        CategoryID,
        Condition,
        ImageURL,
        Rating,
        ReviewCount,
        SoldCount,
        IsActive,
        CreatedAt
      FROM Products
      WHERE IsActive = 1
      ORDER BY CreatedAt DESC
    `);
    
    console.log('✅ Query successful!');
    console.log('Products found:', result.recordset.length);
    
    if (result.recordset.length > 0) {
      console.log('\nFirst 3 products:');
      result.recordset.slice(0, 3).forEach(p => {
        console.log(`  - [${p.ProductID}] ${p.ProductName} - ${p.Price} Birr`);
      });
      
      console.log('\n✅ PRODUCTS ARE IN DATABASE!');
      console.log('Backend should be able to fetch them.');
    } else {
      console.log('\n❌ No products found!');
    }
    
  } catch (error) {
    console.log('\n❌ ERROR:', error.message);
    if (error.message.includes('Invalid column name')) {
      const match = error.message.match(/Invalid column name '(\w+)'/);
      if (match) {
        console.log(`\n🚨 Column '${match[1]}' does not exist!`);
        console.log('The Products table structure is still incorrect.');
      }
    }
    console.log('\nFull error:');
    console.error(error);
  } finally {
    process.exit(0);
  }
}

test();
