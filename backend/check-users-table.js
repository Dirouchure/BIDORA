require('dotenv').config();
const { getPool } = require('./config/db');

async function checkUsersTable() {
  try {
    console.log('Checking Users table...\n');
    
    const pool = await getPool();
    
    // Check columns
    const columns = await pool.request().query(`
      SELECT COLUMN_NAME, DATA_TYPE 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_NAME = 'Users' 
      ORDER BY ORDINAL_POSITION
    `);
    
    console.log('Users table columns:');
    columns.recordset.forEach(col => {
      console.log(`  - ${col.COLUMN_NAME} (${col.DATA_TYPE})`);
    });
    
    console.log('\nTrying to insert a test user...');
    
    // Try insert
    try {
      const result = await pool.request().query(`
        INSERT INTO Users (FullName, Email, PhoneNumber, PasswordHash, RoleID, PreferredLanguage, IsActive)
        OUTPUT INSERTED.UserID
        VALUES ('Test User', 'test@test.com', '0911111111', 'testhash', 1, 'en', 1)
      `);
      
      console.log('✅ Insert works! UserID:', result.recordset[0].UserID);
      
      // Delete test user
      await pool.request().query(`DELETE FROM Users WHERE Email = 'test@test.com'`);
      console.log('✅ Test user deleted');
      
    } catch (insertErr) {
      console.log('❌ Insert failed:', insertErr.message);
      console.log('\nMissing columns or wrong column names!');
    }
    
  } catch (error) {
    console.log('❌ Error:', error.message);
  }
  
  process.exit(0);
}

checkUsersTable();
