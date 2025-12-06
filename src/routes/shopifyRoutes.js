// src/routes/shopifyRoutes.js
const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const shopifyController = require('../controllers/shopifyController');

// Connect a Shopify store (save domain + token)
router.post('/connect', authMiddleware, shopifyController.connectShopify);

// Manually trigger sync from Shopify -> DB
router.post('/sync', authMiddleware, shopifyController.syncShopifyData);

module.exports = router;
