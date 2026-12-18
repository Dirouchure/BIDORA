/**
 * Add products directly via Node.js (bypass SQL execution policy)
 */

require('dotenv').config();
const { getPool, sql } = require('./config/db');

const products = [
  {
    name: 'Apple iPhone 14 Pro',
    description: 'Latest iPhone with A16 Bionic chip, 48MP camera, and Dynamic Island',
    price: 45000.00,
    stock: 15,
    category: 1,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1678685888221-cda773a3dcdb?w=500',
    rating: 4.8,
    reviews: 234,
    sold: 89
  },
  {
    name: 'Samsung Galaxy S23 Ultra',
    description: 'Flagship Android phone with 200MP camera and S Pen',
    price: 42000.00,
    stock: 20,
    category: 1,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500',
    rating: 4.7,
    reviews: 189,
    sold: 67
  },
  {
    name: 'MacBook Air M2',
    description: 'Thin and light laptop with M2 chip, 13.6" Retina display',
    price: 65000.00,
    stock: 10,
    category: 1,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500',
    rating: 4.9,
    reviews: 456,
    sold: 123
  },
  {
    name: 'Sony WH-1000XM5',
    description: 'Premium noise-cancelling wireless headphones',
    price: 15000.00,
    stock: 30,
    category: 1,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=500',
    rating: 4.8,
    reviews: 567,
    sold: 234
  },
  {
    name: 'Nike Air Max 270',
    description: 'Comfortable running shoes with Air Max cushioning',
    price: 5500.00,
    stock: 50,
    category: 2,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
    rating: 4.6,
    reviews: 890,
    sold: 456
  },
  {
    name: 'Levi\'s 501 Original Jeans',
    description: 'Classic straight-fit jeans, 100% cotton denim',
    price: 2800.00,
    stock: 100,
    category: 2,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=500',
    rating: 4.7,
    reviews: 1234,
    sold: 789
  },
  {
    name: 'Adidas Ultraboost 22',
    description: 'High-performance running shoes with Boost technology',
    price: 6500.00,
    stock: 40,
    category: 2,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=500',
    rating: 4.8,
    reviews: 567,
    sold: 234
  },
  {
    name: 'IKEA MALM Bed Frame',
    description: 'Modern bed frame with adjustable sides, Queen size',
    price: 12000.00,
    stock: 15,
    category: 3,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=500',
    rating: 4.5,
    reviews: 234,
    sold: 89
  },
  {
    name: 'KitchenAid Stand Mixer',
    description: 'Professional 5-quart stand mixer with 10 speeds',
    price: 18000.00,
    stock: 20,
    category: 3,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1570222094114-d054a817e56b?w=500',
    rating: 4.9,
    reviews: 567,
    sold: 345
  },
  {
    name: 'Yoga Mat Premium',
    description: 'Non-slip exercise mat, 6mm thick with carrying strap',
    price: 1500.00,
    stock: 80,
    category: 4,
    condition: 'New',
    image: 'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500',
    rating: 4.6,
    reviews: 345,
    sold: 234
  }
];

async function addProducts() {
  try {
    console.log('🚀 Adding products to database...\n');
    
    const pool = await getPool();
    console.log('✅ Database connected\n');
    
    // Clear old products first
    console.log('🗑️  Clearing old products...');
    await pool.request().query('DELETE FROM Products');
    console.log('✅ Old products cleared\n');
    
    // Add new products
    let added = 0;
    for (const product of products) {
      try {
        await pool.request()
          .input('name', sql.NVarChar(255), product.name)
          .input('description', sql.NVarChar(sql.MAX), product.description)
          .input('price', sql.Decimal(10, 2), product.price)
          .input('stock', sql.Int, product.stock)
          .input('category', sql.Int, product.category)
          .input('condition', sql.NVarChar(50), product.condition)
          .input('image', sql.NVarChar(sql.MAX), product.image)
          .input('rating', sql.Decimal(3, 2), product.rating)
          .input('reviews', sql.Int, product.reviews)
          .input('sold', sql.Int, product.sold)
          .input('seller', sql.Int, 1) // Default seller ID
          .query(`
            INSERT INTO Products 
            (ProductName, Description, Price, StockQuantity, CategoryID, 
             Condition, ImageURL, Rating, ReviewCount, SoldCount, SellerID, IsActive)
            VALUES 
            (@name, @description, @price, @stock, @category, 
             @condition, @image, @rating, @reviews, @sold, @seller, 1)
          `);
        
        added++;
        console.log(`✅ Added: ${product.name}`);
      } catch (err) {
        console.log(`❌ Failed to add ${product.name}: ${err.message}`);
      }
    }
    
    console.log(`\n🎉 Successfully added ${added} out of ${products.length} products!`);
    console.log('\n✅ Now refresh your browser: http://localhost:3000/products');
    
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error(err);
    process.exit(1);
  }
}

addProducts();
