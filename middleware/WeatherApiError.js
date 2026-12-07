/**
 * Custom Error class for Weather API and validation errors.
 */
class WeatherApiError extends Error {
  constructor(message, statusCode = 500, code = 'WEATHER_ERROR') {
    super(message);
    this.name = 'WeatherApiError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

module.exports = { WeatherApiError };
