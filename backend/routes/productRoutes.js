const express = require('express');
const {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  searchProducts,
  getProductsByCategory,
  getSellerProducts
} = require('../controllers/productController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// Public routes
router.get('/', getAllProducts);
router.get('/search', searchProducts);
router.get('/category/:categoryId', getProductsByCategory);
router.get('/seller/:sellerId', getSellerProducts);
router.get('/:id', getProductById);

// Protected routes (Seller only)
router.post('/', authenticate, authorizeRoles('seller', 'admin'), upload.single('image'), createProduct);
router.put('/:id', authenticate, authorizeRoles('seller', 'admin'), upload.single('image'), updateProduct);
router.delete('/:id', authenticate, authorizeRoles('seller', 'admin'), deleteProduct);

// Image upload
router.post('/:id/images', authenticate, authorizeRoles('seller', 'admin'), upload.array('images', 5), async (req, res) => {
  try {
    const { id } = req.params;
    const files = req.files;
    
    if (!files || files.length === 0) {
      return res.status(400).json({ error: 'No images uploaded' });
    }
    
    const pool = await require('../config/db').getPool();
    
    for (let i = 0; i < files.length; i++) {
      const imageUrl = `/uploads/${files[i].filename}`;
      const isPrimary = i === 0 ? 1 : 0;
      
      await pool
        .request()
        .input('productId', require('../config/db').sql.Int, parseInt(id))
        .input('imageUrl', require('../config/db').sql.NVarChar(500), imageUrl)
        .input('isPrimary', require('../config/db').sql.Bit, isPrimary)
        .query(`
          INSERT INTO Product_Images (ProductID, ImageURL, IsPrimary)
          VALUES (@productId, @imageUrl, @isPrimary)
        `);
    }
    
    res.json({
      success: true,
      message: 'Images uploaded successfully',
      count: files.length
    });
  } catch (err) {
    console.error('Error uploading images:', err);
    res.status(500).json({ error: 'Failed to upload images' });
  }
});

module.exports = router;