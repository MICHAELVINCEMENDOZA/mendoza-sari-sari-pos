const express = require('express');
const { requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/posController');

const router = express.Router();
router.use(requireRole('sales_rep'));

router.get('/dashboard', ctrl.dashboardScreen);
router.get('/', ctrl.posScreen);
router.get('/api/products', ctrl.searchProducts);
router.post('/checkout', ctrl.postCheckout);
router.get('/receipt/:id', ctrl.viewReceipt);

router.get('/inventory', ctrl.inventoryScreen);
router.post('/inventory/report', ctrl.postInventoryReport);

module.exports = router;
