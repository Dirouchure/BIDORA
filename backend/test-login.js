/**
 * Test Login - Debug Script
 * Tests database connection and user login
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const { sql, getPool } = require('./config/db');

async function testLogin() {
  try {
    console.log('==========================================');
    console.log('BIDORA Login Test');
    console.log('==========================================\n');

    // Test 1: Database Connection
    console.log('1. Testing database connection...');
    const pool = await getPool();
    console.log('✓ Database connected\n');

    // Test 2: Check Users table structure
    console.log('2. Checking Users table structure...');
    const structure = await pool.request().query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Users'
      ORDER BY ORDINAL_POSITION
    `);
    console.log('Users table columns:');
    structure.recordset.forEach(col => {
      console.log(`   - ${col.COLUMN_NAME} (${col.DATA_TYPE})`);
    });
    console.log('');

    // Test 3: Check if any users exist
    console.log('3. Checking for existing users...');
    const users = await pool.request().query('SELECT TOP 5 * FROM Users');
    if (users.recordset.length === 0) {
      console.log('✗ No users found in database!');
      console.log('  Run CREATE_ADMIN_USER.sql to create test users\n');
    } else {
      console.log(`✓ Found ${users.recordset.length} user(s):`);
      users.recordset.forEach(user => {
        // Try different possible column names
        const email = user.Email || user.email;
        const name = user.FullName || user.full_name || user.name;
        const id = user.UserID || user.user_id || user.id;
        console.log(`   - ID: ${id}, Name: ${name}, Email: ${email}`);
      });
      console.log('');
    }

    // Test 4: Check Roles table
    console.log('4. Checking Roles table...');
    const roles = await pool.request().query('SELECT * FROM Roles');
    console.log(`✓ Found ${roles.recordset.length} role(s):`);
    roles.recordset.forEach(role => {
      const roleName = role.RoleName || role.role_name || role.name;
      const roleId = role.RoleID || role.role_id || role.id;
      console.log(`   - ID: ${roleId}, Name: ${roleName}`);
    });
    console.log('');

    // Test 5: Try to login with admin credentials
    console.log('5. Testing login with admin@bidora.com...');
    const testEmail = 'admin@bidora.com';
    const testPassword = 'admin123';

    const result = await pool
      .request()
      .input('email', sql.NVarChar(255), testEmail)
      .query('SELECT * FROM Users WHERE Email = @email OR email = @email');

    if (result.recordset.length === 0) {
      console.log('✗ User admin@bidora.com not found!');
      console.log('  Create user by running: CREATE_ADMIN_USER.sql\n');
    } else {
      const user = result.recordset[0];
      console.log('✓ User found:', user);
      
      // Try to verify password
      const passwordHash = user.PasswordHash || user.password_hash;
      if (passwordHash) {
        const isValid = await bcrypt.compare(testPassword, passwordHash);
        if (isValid) {
          console.log('✓ Password is correct!');
          console.log('\n✓ LOGIN SHOULD WORK!\n');
        } else {
          console.log('✗ Password is incorrect');
          console.log('  Password hash in DB:', passwordHash);
          console.log('  Try regenerating with: node generate-hash.js admin123\n');
        }
      } else {
        console.log('✗ No password hash found in user record\n');
      }
    }

    console.log('==========================================');
    console.log('Test Complete');
    console.log('==========================================');

  } catch (error) {
    console.error('✗ Error:', error.message);
    console.error('\nFull error:', error);
  } finally {
    process.exit(0);
  }
}

testLogin();
