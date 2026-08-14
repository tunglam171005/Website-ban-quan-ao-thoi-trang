const express = require('express');
const router = express.Router();
const { getProducts, getProductBySlug, getCategories, addReview } = require('../controllers/productController');
const { authenticate } = require('../middleware/auth');

router.get('/categories', getCategories);
router.get('/', getProducts);
router.get('/:slug', getProductBySlug);
router.post('/:product_id/reviews', authenticate, addReview);

module.exports = router;
