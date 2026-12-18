require('dotenv').config();
const { getPool } = require('./config/db');

async function checkAllTables() {
  try {
    console.log('Connecting to database...\n');
    const pool = await getPool();
    
    const tables = ['Users', 'Products', 'Categories', 'CartItems', 'Orders', 'Roles'];
    
    for (const table of tables) {
      console.log(`\n${'='.repeat(50)}`);
      console.log(`TABLE: ${table}`);
      console.log('='.repeat(50));
      
      // Check if table exists
      const tableCheck = await pool.request().query(`
        SELECT TABLE_NAME 
        FROM INFORMATION_SCHEMA.TABLES 
        WHERE TABLE_NAME = '${table}'
      `);
      
      if (tableCheck.recordset.length === 0) {
        console.log(`❌ ${table} table does NOT exist!`);
        continue;
      }
      
      console.log(`✓ ${table} table exists\n`);
      
      // Show columns
      const columns = await pool.request().query(`
        SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE, CHARACTER_MAXIMUM_LENGTH
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_NAME = '${table}' 
        ORDER BY ORDINAL_POSITION
      `);
      
      console.log('Columns:');
      columns.recordset.forEach(col => {
        const length = col.CHARACTER_MAXIMUM_LENGTH ? `(${col.CHARACTER_MAXIMUM_LENGTH})` : '';
        const nullable = col.IS_NULLABLE === 'YES' ? 'NULL' : 'NOT NULL';
        console.log(`  ${col.COLUMN_NAME.padEnd(25)} ${col.DATA_TYPE}${length.padEnd(10)} ${nullable}`);
      });
      
      // Show count
      try {
        const countResult = await pool.request().query(`SELECT COUNT(*) as cnt FROM ${table}`);
        console.log(`\nRecord count: ${countResult.recordset[0].cnt}`);
      } catch (e) {
        console.log(`\nCannot count records: ${e.message}`);
      }
    }
    
    console.log('\n' + '='.repeat(50));
    console.log('✅ Database schema check complete!');
    console.log('='.repeat(50));
    
  } catch (error) {
    console.error('\n❌ Error:', error.message);
  } finally {
    process.exit(0);
  }
}

checkAllTables();
