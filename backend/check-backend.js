require('dotenv').config();
const { getPool } = require('./config/db');

async function checkEverything() {
  console.log('\n=== CHECKING BACKEND ===\n');
  
  try {
    // 1. Check database connection
    console.log('1. Database connection...');
    const pool = await getPool();
    console.log('   ✅ Connected\n');
    
    // 2. Check if Products table exists and has data
    console.log('2. Checking Products table...');
    const result = await pool.request().query(`
      SELECT TOP 5 ProductID, ProductName, Price, IsActive 
      FROM Products 
      WHERE IsActive = 1
    `);
    
    console.log(`   ✅ Found ${result.recordset.length} products`);
    
    if (result.recordset.length === 0) {
      console.log('\n   ❌ NO PRODUCTS IN DATABASE!');
      console.log('   Solution: Run FINAL_COMPLETE_FIX.sql in SSMS\n');
      process.exit(1);
    }
    
    console.log('\n   Products:');
    result.recordset.forEach(p => {
      console.log(`   - [${p.ProductID}] ${p.ProductName} - ${p.Price} Birr`);
    });
    
    // 3. Test the API query
    console.log('\n3. Testing API query...');
    const apiResult = await pool.request().query(`
      SELECT 
        p.ProductID,
        p.ProductName,
        p.Description,
        p.Price,
        p.StockQuantity,
        p.CategoryID,
        p.ImageURL,
        p.Rating,
        p.IsActive
      FROM Products p
      WHERE p.IsActive = 1
      ORDER BY p.CreatedAt DESC
    `);
    
    console.log(`   ✅ API query works! Found ${apiResult.recordset.length} products\n`);
    
    console.log('=== BACKEND IS WORKING! ===\n');
    console.log('Next steps:');
    console.log('1. Make sure backend is running: npm run dev');
    console.log('2. Open: http://localhost:3000/products');
    console.log('3. Check browser console (F12) for errors\n');
    
  } catch (error) {
    console.log('\n❌ ERROR:', error.message);
    
    if (error.message.includes('Invalid column name')) {
      console.log('\n🚨 PROBLEM: Table structure is wrong!');
      console.log('Solution: Run FINAL_COMPLETE_FIX.sql in SSMS\n');
    } else if (error.message.includes('Invalid object name')) {
      console.log('\n🚨 PROBLEM: Products table does not exist!');
      console.log('Solution: Run FINAL_COMPLETE_FIX.sql in SSMS\n');
    } else if (error.message.includes('Login failed')) {
      console.log('\n🚨 PROBLEM: Cannot connect to database!');
      console.log('Check your .env file settings\n');
    }
    
    console.log('Full error:');
    console.error(error);
  }
  
  process.exit(0);
}

checkEverything();
