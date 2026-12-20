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
const seller = [authenticate, authorizeRoles('seller')];

router.get('/', listProducts);
router.get('/mine', ...seller, myProducts); // must stay above '/:id'
router.get('/:id', getProduct);

router.post('/', ...seller, upload.single('image'), createProduct);
router.put('/:id', ...seller, ownProduct, upload.single('image'), updateProduct);
router.delete('/:id', ...seller, ownProduct, deactivateProduct);
router.post('/:id/images', ...seller, ownProduct, upload.array('images', 5), addImages);

module.exports = router;