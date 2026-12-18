require('dotenv').config({ path: './backend/.env' });
const { getPool } = require('./backend/config/db');

async function checkProducts() {
  try {
    console.log('🔍 Checking products...\n');
    
    const pool = await getPool();
    console.log('✅ Database connected\n');
    
    const result = await pool.request().query(`
      SELECT COUNT(*) as Total FROM Products
    `);
    
    console.log(`Total Products: ${result.recordset[0].Total}`);
    
    if (result.recordset[0].Total > 0) {
      const products = await pool.request().query(`
        SELECT TOP 3 ProductID, ProductName, Price, StockQuantity FROM Products
      `);
      
      console.log('\n📦 Sample Products:');
      products.recordset.forEach(p => {
        console.log(`- ${p.ProductName} (${p.Price} ETB)`);
      });
    } else {
      console.log('\n⚠️ No products found! Run ADD_PRODUCTS_WITH_IMAGES.sql');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
}

checkProducts();
