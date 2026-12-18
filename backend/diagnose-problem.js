require('dotenv').config();
const { getPool } = require('./config/db');

console.log('\n╔════════════════════════════════════════════════════════╗');
console.log('║          BIDORA DIAGNOSTIC TOOL                        ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

async function diagnose() {
  try {
    // 1. Check database connection
    console.log('1️⃣  Checking database connection...');
    console.log('   Server:', process.env.DB_SERVER || 'NOT SET');
    console.log('   Database:', process.env.DB_DATABASE || 'NOT SET');
    console.log('   User:', process.env.DB_USER || 'NOT SET');
    
    const pool = await getPool();
    console.log('   ✅ Database connected!\n');

    // 2. Check Products table structure
    console.log('2️⃣  Checking Products table structure...');
    const productsColumns = await pool.request().query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Products' 
      ORDER BY ORDINAL_POSITION
    `);
    
    if (productsColumns.recordset.length === 0) {
      console.log('   ❌ Products table does NOT exist!');
      console.log('\n🚨 SOLUTION: Create the Products table in your database\n');
      return;
    }
    
    const columnNames = productsColumns.recordset.map(r => r.COLUMN_NAME);
    console.log('   Found columns:', columnNames.join(', '));
    
    // Check for required columns
    const required = ['ProductID', 'ProductName', 'Price', 'StockQuantity', 'IsActive'];
    const missing = required.filter(col => !columnNames.includes(col));
    
    if (missing.length > 0) {
      console.log('   ❌ Missing required columns:', missing.join(', '));
      console.log('   Found instead:', columnNames.slice(0, 5).join(', '));
      console.log('\n🚨 PROBLEM: Table uses snake_case (product_id, seller_id)');
      console.log('   Backend expects PascalCase (ProductID, SellerID)');
      console.log('\n✅ SOLUTION: Run this SQL script in SSMS:');
      console.log('   database/URGENT_FIX_PRODUCTS_TABLE.sql\n');
      return;
    }
    
    console.log('   ✅ All required columns exist!\n');

    // 3. Check product count
    console.log('3️⃣  Checking product data...');
    const countResult = await pool.request().query(`
      SELECT 
        COUNT(*) as Total,
        SUM(CASE WHEN IsActive = 1 THEN 1 ELSE 0 END) as Active
      FROM Products
    `);
    
    const counts = countResult.recordset[0];
    console.log('   Total products:', counts.Total);
    console.log('   Active products:', counts.Active);
    
    if (counts.Total === 0) {
      console.log('   ⚠️  No products in database!');
      console.log('\n✅ SOLUTION: Add sample products:');
      console.log('   Run: database/ADD_SAMPLE_PRODUCTS.sql\n');
      return;
    }
    
    console.log('   ✅ Products exist!\n');

    // 4. Test the actual query the backend uses
    console.log('4️⃣  Testing backend product query...');
    try {
      const products = await pool.request().query(`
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
          p.CreatedAt,
          c.CategoryName,
          u.FullName as SellerName
        FROM Products p
        LEFT JOIN Categories c ON p.CategoryID = c.CategoryID
        LEFT JOIN Users u ON p.SellerID = u.UserID
        WHERE p.IsActive = 1
        ORDER BY p.CreatedAt DESC
      `);
      
      console.log('   ✅ Query successful!');
      console.log('   Retrieved', products.recordset.length, 'products\n');
      
      if (products.recordset.length > 0) {
        console.log('   Sample product:');
        const sample = products.recordset[0];
        console.log('     ID:', sample.ProductID);
        console.log('     Name:', sample.ProductName);
        console.log('     Price:', sample.Price);
        console.log('     Stock:', sample.StockQuantity);
        console.log('     Category:', sample.CategoryName || 'N/A');
      }
      
    } catch (queryError) {
      console.log('   ❌ Query FAILED!');
      console.log('   Error:', queryError.message);
      
      if (queryError.message.includes('Invalid column name')) {
        console.log('\n🚨 PROBLEM: Column name mismatch!');
        console.log('   Your table still uses snake_case columns');
        console.log('\n✅ SOLUTION: Run this SQL script in SSMS:');
        console.log('   database/URGENT_FIX_PRODUCTS_TABLE.sql\n');
      }
      return;
    }

    // 5. Check Categories table
    console.log('\n5️⃣  Checking Categories table...');
    try {
      const categories = await pool.request().query(`
        SELECT CategoryID, CategoryName FROM Categories
      `);
      console.log('   ✅ Categories table exists!');
      console.log('   Found', categories.recordset.length, 'categories\n');
    } catch (e) {
      console.log('   ⚠️  Categories table issue:', e.message);
      console.log('   (Optional - products can work without categories)\n');
    }

    // 6. Check Users table
    console.log('6️⃣  Checking Users table...');
    try {
      const users = await pool.request().query(`
        SELECT UserID, FullName, Email FROM Users
      `);
      console.log('   ✅ Users table exists!');
      console.log('   Found', users.recordset.length, 'users\n');
    } catch (e) {
      console.log('   ❌ Users table issue:', e.message);
      if (e.message.includes('Invalid column name')) {
        console.log('\n✅ SOLUTION: Run this SQL script in SSMS:');
        console.log('   database/FIX_USERS_TABLE.sql\n');
      }
    }

    // 7. Check CartItems table
    console.log('7️⃣  Checking CartItems table...');
    try {
      const cart = await pool.request().query(`
        SELECT COUNT(*) as cnt FROM CartItems
      `);
      console.log('   ✅ CartItems table exists!\n');
    } catch (e) {
      console.log('   ⚠️  CartItems table does not exist');
      console.log('   Cart functionality will not work');
      console.log('\n✅ SOLUTION: Run this SQL script in SSMS:');
      console.log('   database/CREATE_CART_TABLE.sql\n');
    }

    // Final summary
    console.log('\n╔════════════════════════════════════════════════════════╗');
    console.log('║                 DIAGNOSIS COMPLETE                     ║');
    console.log('╚════════════════════════════════════════════════════════╝\n');
    console.log('✅ Database connection: OK');
    console.log('✅ Products table: OK');
    console.log('✅ Products data: OK');
    console.log('✅ Backend query: OK');
    console.log('\n🎉 Everything looks good! Backend should work.\n');
    console.log('📱 Test these URLs:');
    console.log('   Backend API: http://localhost:5000/api/products');
    console.log('   Products Page: http://localhost:3000/products\n');

  } catch (error) {
    console.log('\n❌ DIAGNOSTIC FAILED!');
    console.log('\nError:', error.message);
    console.log('\nFull error details:');
    console.error(error);
    
    if (error.message.includes('Login failed')) {
      console.log('\n🚨 DATABASE CONNECTION PROBLEM!');
      console.log('   Check your .env file:');
      console.log('   - DB_SERVER=localhost');
      console.log('   - DB_DATABASE=BIDORA');
      console.log('   - DB_USER=sa');
      console.log('   - DB_PASSWORD=your_password\n');
    }
  } finally {
    process.exit(0);
  }
}

diagnose();
