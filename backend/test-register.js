require('dotenv').config();
const { getPool } = require('./config/db');
const bcrypt = require('bcryptjs');

async function testRegister() {
  console.log('=== TESTING REGISTRATION ===\n');
  
  // Test data
  const testUser = {
    full_name: 'Test Registration',
    email: 'testreg@bidora.com',
    phone: '0912345678',
    password: 'test123456'
  };
  
  try {
    console.log('1. Connecting to database...');
    const pool = await getPool();
    console.log('✓ Connected to database\n');
    
    console.log('2. Hashing password...');
    const passwordHash = await bcrypt.hash(testUser.password, 10);
    console.log('✓ Password hashed\n');
    
    console.log('3. Checking if email exists...');
    const existing = await pool
      .request()
      .input('email', testUser.email.toLowerCase())
      .query('SELECT UserID FROM Users WHERE Email = @email');
    
    if (existing.recordset.length > 0) {
      console.log('! Email already exists, deleting old user...');
      await pool.request()
        .input('email', testUser.email.toLowerCase())
        .query('DELETE FROM Users WHERE Email = @email');
      console.log('✓ Old user deleted\n');
    } else {
      console.log('✓ Email is available\n');
    }
    
    console.log('4. Inserting new user...');
    console.log('SQL:', `
      INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive)
      VALUES ('${testUser.full_name}', '${testUser.email}', '${testUser.phone}', '[hash]', 1, 'en', 1)
    `);
    
    const result = await pool
      .request()
      .input('fullName', testUser.full_name)
      .input('email', testUser.email.toLowerCase())
      .input('phone', testUser.phone)
      .input('passwordHash', passwordHash)
      .query(`
        INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive)
        VALUES (@fullName, @email, @phone, @passwordHash, 1, 'en', 1);
        
        SELECT SCOPE_IDENTITY() AS UserID;
      `);
    
    const userId = result.recordset[0].UserID;
    console.log('✓ User inserted with ID:', userId);
    console.log('\n✅ REGISTRATION TEST PASSED!\n');
    
    // Verify the user was created
    const verify = await pool.request()
      .input('userId', userId)
      .query('SELECT UserID, FullName, Email, PhoneNumber, RoleID FROM Users WHERE UserID = @userId');
    
    console.log('Created user:');
    console.log(verify.recordset[0]);
    
  } catch (err) {
    console.error('❌ REGISTRATION TEST FAILED!');
    console.error('Error:', err.message);
    console.error('Error number:', err.number);
    console.error('Error state:', err.state);
    console.error('Full error:', err);
  }
  
  process.exit(0);
}

testRegister();
