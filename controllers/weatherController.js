const weatherService = require('../services/weatherService');

/**
 * GET /api/weather?city=<cityName>
 * Returns current weather and 5-day forecast for the requested city.
 */
async function getWeather(req, res, next) {
  try {
    const { city } = req.query;
    const data = await weatherService.fetchCompleteWeather(city);

    res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/weather/current?city=<cityName>
 * Returns current weather only.
 */
async function getCurrentWeather(req, res, next) {
  try {
    const { city } = req.query;
    const current = await weatherService.fetchCurrentWeather(city);

    res.status(200).json({
      success: true,
      data: current,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/weather/forecast?city=<cityName>
 * Returns 5-day forecast only.
 */
async function getForecastWeather(req, res, next) {
  try {
    const { city } = req.query;
    const forecastData = await weatherService.fetchFiveDayForecast(city);

    res.status(200).json({
      success: true,
      data: forecastData,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/health
 * Simple server health-check endpoint.
 */
function healthCheck(_req, res) {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  const isApiKeyConfigured = Boolean(
    apiKey && apiKey.trim() !== '' && apiKey !== '4db8340018e7ba6a543a83c399cbd240'
  );

  res.status(200).json({
    success: true,
    status: 'ok',
    apiKeyConfigured: isApiKeyConfigured,
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  getWeather,
  getCurrentWeather,
  getForecastWeather,
  healthCheck,
};
