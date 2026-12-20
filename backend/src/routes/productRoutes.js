const express = require('express');
const { createProduct, listProducts, getProduct } = require('../controllers/productController');
const {
  ownProduct,
  myProducts,
  updateProduct,
  deactivateProduct,
  addImages,
} = require('../controllers/productManageController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();
const productManager = [authenticate, authorizeRoles('seller', 'admin')];

router.get('/', listProducts);
router.get('/mine', ...productManager, myProducts); // must stay above '/:id'
router.get('/:id', getProduct);

router.post('/', ...productManager, upload.single('image'), createProduct);
router.put('/:id', ...productManager, ownProduct, upload.single('image'), updateProduct);
router.delete('/:id', ...productManager, ownProduct, deactivateProduct);
router.post('/:id/images', ...productManager, ownProduct, upload.array('images', 5), addImages);

module.exports = router;