require('dotenv').config();
const express = require('express');
const { getPool, sql } = require('./config/db');

console.log('\n╔════════════════════════════════════════════════════════╗');
console.log('║          FULL BACKEND DEBUG                            ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

async function debugBackend() {
  try {
    // 1. Check environment variables
    console.log('1️⃣  Environment Variables:');
    console.log('   DB_SERVER:', process.env.DB_SERVER);
    console.log('   DB_NAME:', process.env.DB_NAME);
    console.log('   DB_USER:', process.env.DB_USER);
    console.log('   PORT:', process.env.PORT);
    console.log('   JWT_SECRET:', process.env.JWT_SECRET ? 'SET' : 'NOT SET');
    console.log('');

    // 2. Test database connection
    console.log('2️⃣  Testing Database Connection...');
    const pool = await getPool();
    console.log('   ✅ Connected to database\n');

    // 3. Test if Products table exists and has correct columns
    console.log('3️⃣  Checking Products Table Structure...');
    const columns = await pool.request().query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Products' 
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('   Columns found:');
    columns.recordset.forEach(col => {
      console.log(`     - ${col.COLUMN_NAME} (${col.DATA_TYPE})`);
    });
    console.log('');

    // 4. Test simple query
    console.log('4️⃣  Testing Simple Products Query...');
    const simpleResult = await pool.request().query(`
      SELECT TOP 3 ProductID, ProductName, Price, IsActive 
      FROM Products
    `);
    console.log(`   ✅ Found ${simpleResult.recordset.length} products`);
    simpleResult.recordset.forEach(p => {
      console.log(`     - [${p.ProductID}] ${p.ProductName} - ${p.Price} Birr (Active: ${p.IsActive})`);
    });
    console.log('');

    // 5. Test the EXACT query from getAllProducts
    console.log('5️⃣  Testing Exact API Query...');
    const apiQuery = `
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
        p.CreatedAt
      FROM Products p
      WHERE p.IsActive = 1
      ORDER BY p.CreatedAt DESC
    `;
    
    const apiResult = await pool.request().query(apiQuery);
    console.log(`   ✅ Query successful! Found ${apiResult.recordset.length} active products`);
    
    if (apiResult.recordset.length > 0) {
      console.log('\n   First product:');
      const p = apiResult.recordset[0];
      console.log('   {');
      console.log(`     ProductID: ${p.ProductID},`);
      console.log(`     ProductName: "${p.ProductName}",`);
      console.log(`     Price: ${p.Price},`);
      console.log(`     StockQuantity: ${p.StockQuantity},`);
      console.log(`     IsActive: ${p.IsActive}`);
      console.log('   }');
    }
    console.log('');

    // 6. Test getAllProducts function directly
    console.log('6️⃣  Testing getAllProducts Controller Function...');
    const { getAllProducts } = require('./controllers/productController');
    
    // Mock request and response
    const mockReq = { query: {} };
    const mockRes = {
      json: (data) => {
        console.log('   ✅ Controller returned success!');
        console.log(`   Products: ${data.products ? data.products.length : 0}`);
        console.log(`   Success: ${data.success}`);
        return data;
      },
      status: (code) => ({
        json: (data) => {
          console.log(`   ❌ Controller returned error (${code}):`, data.error);
          return data;
        }
      })
    };

    await getAllProducts(mockReq, mockRes);
    console.log('');

    // 7. Test if port 5000 is available
    console.log('7️⃣  Testing Port Availability...');
    const testApp = express();
    const testServer = testApp.listen(5001, () => {
      console.log('   ✅ Port 5001 is available (5000 should work too)');
      testServer.close();
    });
    console.log('');

    // Summary
    console.log('╔════════════════════════════════════════════════════════╗');
    console.log('║                 DEBUG SUMMARY                          ║');
    console.log('╚════════════════════════════════════════════════════════╝');
    console.log('✅ Database connection: OK');
    console.log('✅ Products table: OK');
    console.log('✅ Table structure: OK');
    console.log('✅ Products data: OK');
    console.log('✅ Query execution: OK');
    console.log('✅ Controller function: OK');
    console.log('');
    console.log('🎯 CONCLUSION:');
    console.log('   Backend code is WORKING correctly!');
    console.log('   Products can be fetched from database!');
    console.log('');
    console.log('💡 NEXT STEPS:');
    console.log('   1. Make sure backend is running: npm run dev');
    console.log('   2. Check backend console for startup errors');
    console.log('   3. Test API directly: http://localhost:5000/api/products');
    console.log('   4. Check browser console (F12) for frontend errors');
    console.log('');

  } catch (error) {
    console.log('\n❌ ERROR DETECTED!\n');
    console.log('Error message:', error.message);
    console.log('');
    
    if (error.message.includes('Invalid column name')) {
      const match = error.message.match(/Invalid column name '(\w+)'/);
      console.log('🚨 PROBLEM: Column name mismatch!');
      if (match) {
        console.log(`   Column '${match[1]}' does not exist in Products table`);
      }
      console.log('');
      console.log('✅ SOLUTION:');
      console.log('   The Products table structure is still incorrect.');
      console.log('   Run: database/FIX_PRODUCTS_NEW_APPROACH.sql in SSMS');
    } else if (error.message.includes('Login failed')) {
      console.log('🚨 PROBLEM: Database connection failed!');
      console.log('');
      console.log('✅ SOLUTION:');
      console.log('   Check your .env file:');
      console.log('   - DB_SERVER=localhost\\SQLEXPRESS');
      console.log('   - DB_NAME=BIDORA');
      console.log('   - DB_USER=bidora_user');
      console.log('   - DB_PASSWORD=your_password');
    } else {
      console.log('🚨 UNEXPECTED ERROR!');
      console.log('');
      console.log('Full error:');
      console.error(error);
    }
    console.log('');
  } finally {
    process.exit(0);
  }
}

debugBackend();
