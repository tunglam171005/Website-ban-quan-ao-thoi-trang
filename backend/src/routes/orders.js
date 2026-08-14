const express = require('express');
const router = express.Router();
const { createOrder, getMyOrders, getOrderDetail, cancelOrder } = require('../controllers/orderController');
const { authenticate } = require('../middleware/auth');

// Đặt hàng không cần đăng nhập (guest checkout) hoặc đăng nhập
router.post('/', (req, res, next) => {
  const auth = req.headers['authorization'];
  if (auth) {
    require('../middleware/auth').authenticate(req, res, next);
  } else {
    next();
  }
}, createOrder);

router.use(authenticate);
router.get('/', getMyOrders);
router.get('/:code', getOrderDetail);
router.put('/:code/cancel', cancelOrder);

module.exports = router;
