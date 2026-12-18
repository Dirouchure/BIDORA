/**
 * Check Database Structure
 */

require('dotenv').config();
const { getPool } = require('./config/db');

async function checkDatabase() {
  try {
    console.log('==========================================');
    console.log('Checking Database Structure');
    console.log('==========================================\n');

    const pool = await getPool();

    // Check if Users table exists
    const tableCheck = await pool.request().query(`
      SELECT TABLE_NAME 
      FROM INFORMATION_SCHEMA.TABLES 
      WHERE TABLE_NAME IN ('Users', 'Roles')
    `);

    console.log('Tables found:');
    tableCheck.recordset.forEach(t => console.log('  -', t.TABLE_NAME));
    console.log('');

    if (tableCheck.recordset.some(t => t.TABLE_NAME === 'Users')) {
      // Get Users table columns
      const columns = await pool.request().query(`
        SELECT COLUMN_NAME, DATA_TYPE, CHARACTER_MAXIMUM_LENGTH, IS_NULLABLE
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_NAME = 'Users'
        ORDER BY ORDINAL_POSITION
      `);

      console.log('Users table columns:');
      columns.recordset.forEach(col => {
        const nullable = col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL';
        const length = col.CHARACTER_MAXIMUM_LENGTH ? `(${col.CHARACTER_MAXIMUM_LENGTH})` : '';
        console.log(`  - ${col.COLUMN_NAME} ${col.DATA_TYPE}${length} ${nullable}`);
      });
      console.log('');

      // Try to select from Users
      const users = await pool.request().query('SELECT TOP 1 * FROM Users');
      if (users.recordset.length > 0) {
        console.log('Sample user record (first user):');
        const user = users.recordset[0];
        Object.keys(user).forEach(key => {
          const value = key.toLowerCase().includes('password') ? '***' : user[key];
          console.log(`  ${key}: ${value}`);
        });
      } else {
        console.log('No users in database yet.');
      }
      console.log('');
    }

    if (tableCheck.recordset.some(t => t.TABLE_NAME === 'Roles')) {
      // Get Roles
      const roles = await pool.request().query('SELECT * FROM Roles');
      console.log('Roles in database:');
      roles.recordset.forEach(role => {
        const roleId = role.RoleID || role.role_id || role.id;
        const roleName = role.RoleName || role.role_name || role.name;
        console.log(`  - ID: ${roleId}, Name: ${roleName}`);
      });
      console.log('');
    }

    console.log('==========================================');
    console.log('Database check complete!');
    console.log('==========================================');

  } catch (error) {
    console.error('Error:', error.message);
    if (error.number === 207) {
      console.error('\n⚠️  Column name mismatch!');
      console.error('The database schema does not match the backend code.');
    }
  } finally {
    process.exit(0);
  }
}

checkDatabase();
