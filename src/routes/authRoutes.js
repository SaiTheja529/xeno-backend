// src/routes/authRoutes.js
const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// Register new tenant + user
router.post('/register', authController.register);

// Login existing user
router.post('/login', authController.login);

module.exports = router;
