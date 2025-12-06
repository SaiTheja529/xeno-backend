// src/routes/devRoutes.js
const express = require('express');
const router = express.Router();
const devController = require('../controllers/devController');
const authMiddleware = require('../middleware/authMiddleware');

// Protected dev route
router.get('/seed-sample-data', authMiddleware, devController.seedSampleData);

module.exports = router;
