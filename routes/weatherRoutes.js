const express = require('express');
const weatherController = require('../controllers/weatherController');

const router = express.Router();

// Weather endpoints
router.get('/weather', weatherController.getWeather);
router.get('/weather/current', weatherController.getCurrentWeather);
router.get('/weather/forecast', weatherController.getForecastWeather);

// Health check endpoint
router.get('/health', weatherController.healthCheck);

module.exports = router;
