const axios = require('axios');
const { WeatherApiError } = require('../middleware/WeatherApiError');

const OPENWEATHER_BASE_URL = 'https://api.openweathermap.org/data/2.5';
const OPENWEATHER_ICON_BASE_URL = 'https://openweathermap.org/img/wn';
const REQUEST_TIMEOUT_MS = 10000;

/**
 * Validates and retrieves the OpenWeatherMap API key from environment variables.
 */
function getApiKey() {
  const apiKey = process.env.OPENWEATHER_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'your_openweathermap_api_key_here') {
    throw new WeatherApiError(
      'OpenWeatherMap API key is not configured. Please add your OPENWEATHER_API_KEY to the .env file.',
      500,
      'API_KEY_MISSING'
    );
  }
  return apiKey.trim();
}

/**
 * Validates and normalizes the requested city name.
 */
function validateCityName(city) {
  if (typeof city !== 'string' || city.trim().length === 0) {
    throw new WeatherApiError('Please enter a city name.', 400, 'INVALID_INPUT');
  }

  const sanitized = city.trim();
  if (sanitized.length > 100) {
    throw new WeatherApiError(
      'City name is too long. Please enter a valid city name.',
      400,
      'INVALID_INPUT'
    );
  }

  return sanitized;
}

/**
 * Maps OpenWeatherMap main weather condition to a clean UI category.
 */
function mapWeatherCategory(mainCondition = '') {
  const normalized = mainCondition.toLowerCase();
  if (normalized === 'clear') return 'sunny';
  if (normalized === 'clouds') return 'cloudy';
  if (normalized === 'rain' || normalized === 'drizzle') return 'rainy';
  if (normalized === 'snow') return 'snowy';
  if (normalized === 'thunderstorm') return 'stormy';
  return 'misty';
}

/**
 * Formats an OpenWeatherMap icon code into a full HTTPS image URL.
 */
function buildIconUrl(iconCode) {
  return `${OPENWEATHER_ICON_BASE_URL}/${iconCode}@2x.png`;
}

/**
 * Formats a Unix timestamp shifted by the city's timezone offset into YYYY-MM-DD.
 */
function getLocalDateKey(unixSeconds, timezoneOffsetSeconds = 0) {
  const localMs = (unixSeconds + timezoneOffsetSeconds) * 1000;
  return new Date(localMs).toISOString().split('T')[0];
}

/**
 * Formats a YYYY-MM-DD key into readable day and short date labels.
 */
function formatForecastLabels(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const dateObj = new Date(Date.UTC(year, month - 1, day));

  const dayName = dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    timeZone: 'UTC',
  });
  const dateLabel = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  return { dayName, dateLabel };
}

/**
 * Transforms raw OpenWeatherMap current weather payload into a clean frontend-ready object.
 */
function formatCurrentWeather(data) {
  const weatherInfo = (data.weather && data.weather[0]) || {};
  const main = data.main || {};
  const wind = data.wind || {};
  const sys = data.sys || {};

  return {
    city: data.name,
    country: sys.country || '',
    coordinates: data.coord || null,
    temperature: Math.round(main.temp),
    exactTemperature: Number(main.temp?.toFixed(1)),
    feelsLike: Math.round(main.feels_like),
    tempMin: Math.round(main.temp_min),
    tempMax: Math.round(main.temp_max),
    humidity: main.humidity,
    pressure: main.pressure,
    windSpeed: Number((wind.speed || 0).toFixed(1)),
    windSpeedKmh: Math.round((wind.speed || 0) * 3.6),
    windDeg: wind.deg ?? null,
    visibilityKm: typeof data.visibility === 'number' ? Number((data.visibility / 1000).toFixed(1)) : null,
    clouds: data.clouds?.all ?? 0,
    condition: {
      main: weatherInfo.main || 'Unknown',
      description: weatherInfo.description || 'No description available',
      category: mapWeatherCategory(weatherInfo.main),
    },
    icon: weatherInfo.icon || '01d',
    iconUrl: buildIconUrl(weatherInfo.icon || '01d'),
    sunrise: sys.sunrise || null,
    sunset: sys.sunset || null,
    timezone: data.timezone || 0,
    updatedAt: data.dt || Math.floor(Date.now() / 1000),
  };
}

/**
 * Aggregates 3-hour OpenWeatherMap forecast intervals into a 5-day daily forecast.
 */
function formatFiveDayForecast(data) {
  const list = Array.isArray(data.list) ? data.list : [];
  const timezoneOffset = data.city?.timezone || 0;
  const groupedByDate = new Map();

  for (const item of list) {
    const dateKey = getLocalDateKey(item.dt, timezoneOffset);
    if (!groupedByDate.has(dateKey)) {
      groupedByDate.set(dateKey, []);
    }
    groupedByDate.get(dateKey).push(item);
  }

  // Skip partial "today" if 5 upcoming days are available
  const todayKey = getLocalDateKey(Math.floor(Date.now() / 1000), timezoneOffset);
  let dateKeys = Array.from(groupedByDate.keys()).sort();
  const futureKeys = dateKeys.filter((key) => key > todayKey);

  if (futureKeys.length >= 5) {
    dateKeys = futureKeys.slice(0, 5);
  } else {
    dateKeys = dateKeys.slice(0, 5);
  }

  return dateKeys.map((dateKey) => {
    const entries = groupedByDate.get(dateKey);
    const temps = entries.map((e) => e.main.temp);
    const tempMin = Math.round(Math.min(...entries.map((e) => e.main.temp_min)));
    const tempMax = Math.round(Math.max(...entries.map((e) => e.main.temp_max)));

    // Prefer midday (around 12:00 local time) entry for representative icon and condition
    const representative = entries.reduce((closest, current) => {
      const currentHour = new Date((current.dt + timezoneOffset) * 1000).getUTCHours();
      const closestHour = new Date((closest.dt + timezoneOffset) * 1000).getUTCHours();
      return Math.abs(currentHour - 12) < Math.abs(closestHour - 12) ? current : closest;
    }, entries[0]);

    const weatherInfo = (representative.weather && representative.weather[0]) || {};
    const avgHumidity = Math.round(
      entries.reduce((sum, e) => sum + (e.main.humidity || 0), 0) / entries.length
    );
    const avgWind = Number(
      (entries.reduce((sum, e) => sum + (e.wind?.speed || 0), 0) / entries.length).toFixed(1)
    );
    const { dayName, dateLabel } = formatForecastLabels(dateKey);

    return {
      date: dateKey,
      dayName,
      dateLabel,
      temperature: Math.round(representative.main.temp),
      tempMin,
      tempMax,
      avgTemp: Math.round(temps.reduce((a, b) => a + b, 0) / temps.length),
      humidity: avgHumidity,
      windSpeed: avgWind,
      condition: {
        main: weatherInfo.main || 'Unknown',
        description: weatherInfo.description || '',
        category: mapWeatherCategory(weatherInfo.main),
      },
      icon: weatherInfo.icon || '01d',
      iconUrl: buildIconUrl(weatherInfo.icon || '01d'),
    };
  });
}

/**
 * Converts Axios/OpenWeatherMap errors into meaningful WeatherApiError instances.
 */
function handleOpenWeatherError(error, city) {
  if (error instanceof WeatherApiError) {
    return error;
  }

  if (error.response) {
    const { status, data } = error.response;
    const apiMessage = data?.message;

    if (status === 404) {
      return new WeatherApiError(
        `City "${city}" was not found. Please check the spelling and try again.`,
        404,
        'CITY_NOT_FOUND'
      );
    }
    if (status === 401) {
      return new WeatherApiError(
        'Invalid OpenWeatherMap API key. Please verify your OPENWEATHER_API_KEY in the .env file.',
        401,
        'INVALID_API_KEY'
      );
    }
    if (status === 429) {
      return new WeatherApiError(
        'Weather API rate limit exceeded. Please wait a moment and try again.',
        429,
        'RATE_LIMIT_EXCEEDED'
      );
    }

    return new WeatherApiError(
      apiMessage ? `Weather service error: ${apiMessage}` : 'Weather service returned an error.',
      status,
      'UPSTREAM_API_ERROR'
    );
  }

  return new WeatherApiError(
    'Unable to connect to the OpenWeatherMap service. Please check your internet connection and try again.',
    503,
    'SERVICE_UNAVAILABLE'
  );
}

/**
 * Fetches current weather for a given city.
 */
async function fetchCurrentWeather(city, httpClient = axios) {
  const validCity = validateCityName(city);
  const apiKey = getApiKey();

  try {
    const response = await httpClient.get(`${OPENWEATHER_BASE_URL}/weather`, {
      params: {
        q: validCity,
        appid: apiKey,
        units: 'metric',
      },
      timeout: REQUEST_TIMEOUT_MS,
    });

    return formatCurrentWeather(response.data);
  } catch (error) {
    throw handleOpenWeatherError(error, validCity);
  }
}

/**
 * Fetches 5-day forecast for a given city.
 */
async function fetchFiveDayForecast(city, httpClient = axios) {
  const validCity = validateCityName(city);
  const apiKey = getApiKey();

  try {
    const response = await httpClient.get(`${OPENWEATHER_BASE_URL}/forecast`, {
      params: {
        q: validCity,
        appid: apiKey,
        units: 'metric',
      },
      timeout: REQUEST_TIMEOUT_MS,
    });

    return {
      city: response.data.city?.name || validCity,
      country: response.data.city?.country || '',
      forecast: formatFiveDayForecast(response.data),
    };
  } catch (error) {
    throw handleOpenWeatherError(error, validCity);
  }
}

/**
 * Fetches both current weather and 5-day forecast concurrently.
 */
async function fetchCompleteWeather(city, httpClient = axios) {
  const validCity = validateCityName(city);
  const [current, forecastResult] = await Promise.all([
    fetchCurrentWeather(validCity, httpClient),
    fetchFiveDayForecast(validCity, httpClient),
  ]);

  return {
    current,
    forecast: forecastResult.forecast,
  };
}

module.exports = {
  fetchCurrentWeather,
  fetchFiveDayForecast,
  fetchCompleteWeather,
  formatCurrentWeather,
  formatFiveDayForecast,
  mapWeatherCategory,
  validateCityName,
};
