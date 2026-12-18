/**
 * Quick test to check if products API works
 */

const http = require('http');

console.log('🧪 Testing Products API...\n');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/products',
  method: 'GET',
  headers: {
    'Content-Type': 'application/json'
  }
};

const req = http.request(options, (res) => {
  console.log(`Status Code: ${res.statusCode}`);
  console.log(`Headers:`, res.headers);
  
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const parsed = JSON.parse(data);
      console.log('\n✅ Response:');
      console.log(`Success: ${parsed.success}`);
      console.log(`Products Count: ${parsed.count}`);
      console.log(`Total Products: ${parsed.products?.length || 0}`);
      
      if (parsed.products && parsed.products.length > 0) {
        console.log('\n📦 Sample Products:');
        parsed.products.slice(0, 3).forEach((p, i) => {
          console.log(`\n${i + 1}. ${p.ProductName}`);
          console.log(`   Price: ${p.Price} ETB`);
          console.log(`   Stock: ${p.StockQuantity}`);
        });
      } else {
        console.log('\n⚠️ No products found in response');
      }
    } catch (err) {
      console.error('\n❌ Error parsing response:', err.message);
      console.log('Raw response:', data);
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Request error:', error.message);
  console.log('\n💡 Make sure backend server is running: cd backend && node server.js');
});

req.end();
