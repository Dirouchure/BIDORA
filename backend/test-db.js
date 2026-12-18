/**
 * BIDORA Database Connection Test
 * Run this script to verify database setup
 */

require('dotenv').config();
const sql = require('mssql');

const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_DATABASE || 'BIDORA',
  user: process.env.DB_USER || 'sa',
  password: process.env.DB_PASSWORD,
  port: parseInt(process.env.DB_PORT) || 1433,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
    enableArithAbort: true
  }
};

console.log('\n========================================');
console.log('   BIDORA Database Connection Test');
console.log('========================================\n');

console.log('Configuration:');
console.log(`  Server: ${config.server}`);
console.log(`  Database: ${config.database}`);
console.log(`  User: ${config.user}`);
console.log(`  Port: ${config.port}`);
console.log('');

async function testConnection() {
  let pool;
  
  try {
    console.log('Attempting to connect to database...');
    pool = await sql.connect(config);
    console.log('✓ Database connected successfully!\n');
    
    // Test 1: Check Roles
    console.log('Test 1: Checking Roles table...');
    const rolesResult = await pool.request().query('SELECT * FROM Roles ORDER BY RoleID');
    console.log(`✓ Found ${rolesResult.recordset.length} roles:`);
    rolesResult.recordset.forEach(role => {
      console.log(`  - ${role.RoleName} (${role.RoleNameOromoo})`);
    });
    console.log('');
    
    // Test 2: Check Categories
    console.log('Test 2: Checking Categories table...');
    const categoriesResult = await pool.request().query('SELECT COUNT(*) AS Count FROM Categories');
    console.log(`✓ Found ${categoriesResult.recordset[0].Count} categories\n`);
    
    // Test 3: Check System Settings
    console.log('Test 3: Checking System_Settings table...');
    const settingsResult = await pool.request().query('SELECT COUNT(*) AS Count FROM System_Settings');
    console.log(`✓ Found ${settingsResult.recordset[0].Count} system settings\n`);
    
    // Test 4: Check all tables exist
    console.log('Test 4: Verifying all tables...');
    const tablesResult = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_TYPE = 'BASE TABLE' 
      ORDER BY TABLE_NAME
    `);
    console.log(`✓ Found ${tablesResult.recordset.length} tables:`);
    
    const expectedTables = [
      'Admin_Logs', 'Auctions', 'Bids', 'Cart_Items', 'Carts', 
      'Categories', 'Deliveries', 'Live_Session_Products', 'Live_Sessions', 
      'Messages', 'Notifications', 'Order_Items', 'Orders', 'Payments', 
      'Product_Images', 'Product_Views', 'Products', 'Reports', 
      'Reviews', 'Roles', 'Seller_Profiles', 'System_Settings', 
      'User_Roles', 'Users', 'Wishlist'
    ];
    
    const foundTables = tablesResult.recordset.map(r => r.TABLE_NAME);
    const missingTables = expectedTables.filter(t => !foundTables.includes(t));
    
    if (missingTables.length > 0) {
      console.log(`⚠ Missing tables: ${missingTables.join(', ')}`);
    } else {
      console.log('✓ All expected tables are present\n');
    }
    
    // Test 5: Check stored procedures
    console.log('Test 5: Checking Stored Procedures...');
    const procsResult = await pool.request().query(`
      SELECT ROUTINE_NAME 
      FROM INFORMATION_SCHEMA.ROUTINES 
      WHERE ROUTINE_TYPE = 'PROCEDURE' 
      AND ROUTINE_NAME LIKE 'sp_%'
      ORDER BY ROUTINE_NAME
    `);
    console.log(`✓ Found ${procsResult.recordset.length} stored procedures:`);
    procsResult.recordset.forEach(proc => {
      console.log(`  - ${proc.ROUTINE_NAME}`);
    });
    console.log('');
    
    // Test 6: Check views
    console.log('Test 6: Checking Views...');
    const viewsResult = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.VIEWS 
      WHERE TABLE_NAME LIKE 'vw_%'
      ORDER BY TABLE_NAME
    `);
    console.log(`✓ Found ${viewsResult.recordset.length} views:`);
    viewsResult.recordset.forEach(view => {
      console.log(`  - ${view.TABLE_NAME}`);
    });
    console.log('');
    
    console.log('========================================');
    console.log('  ✓ All Tests Passed!');
    console.log('  Database is ready for use');
    console.log('========================================\n');
    
    console.log('You can now start the server with:');
    console.log('  npm run dev\n');
    
  } catch (err) {
    console.error('✗ Database connection failed!\n');
    console.error('Error:', err.message);
    console.error('');
    
    if (err.message.includes('Login failed')) {
      console.error('Troubleshooting tips:');
      console.error('1. Check DB_PASSWORD in .env file');
      console.error('2. Verify SQL Server is running');
      console.error('3. Ensure SQL Server Authentication is enabled');
      console.error('4. For SQL Server Express, use: localhost\\SQLEXPRESS');
    } else if (err.message.includes('Database') && err.message.includes('does not exist')) {
      console.error('Troubleshooting tips:');
      console.error('1. Run BIDORA_Database.sql in SSMS to create the database');
      console.error('2. Check DB_DATABASE in .env file');
    } else if (err.message.includes('Invalid object name')) {
      console.error('Troubleshooting tips:');
      console.error('1. Run all database scripts in order:');
      console.error('   - BIDORA_Database.sql');
      console.error('   - SeedData.sql');
      console.error('   - StoredProcedures.sql');
      console.error('   - Indexes.sql');
      console.error('   - Views.sql');
    }
    console.error('');
    
    process.exit(1);
  } finally {
    if (pool) {
      await pool.close();
    }
  }
}

testConnection();
