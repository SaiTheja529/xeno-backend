// src/routes/metricsRoutes.js
const express = require('express');
const router = express.Router();

const authMiddleware = require('../middleware/authMiddleware');
const metricsController = require('../controllers/metricsController');

console.log('authMiddleware type:', typeof authMiddleware);
console.log('getSummary type:', typeof metricsController.getSummary);

router.get('/summary', authMiddleware, metricsController.getSummary);
router.get('/orders-by-date', authMiddleware, metricsController.getOrdersByDate);
router.get('/top-customers', authMiddleware, metricsController.getTopCustomers);

module.exports = router;
