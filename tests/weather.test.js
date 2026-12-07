const test = require('node:test');
const assert = require('node:assert/strict');
const weatherService = require('../services/weatherService');
const app = require('../app');

// Sample OpenWeatherMap payloads for unit & integration tests
const sampleCurrentPayload = {
  name: 'London',
  sys: { country: 'GB', sunrise: 1700030000, sunset: 1700062000 },
  coord: { lat: 51.5074, lon: -0.1278 },
  main: {
    temp: 14.6,
    feels_like: 13.2,
    temp_min: 12.1,
    temp_max: 16.4,
    humidity: 72,
    pressure: 1015,
  },
  wind: { speed: 4.5, deg: 220 },
  visibility: 10000,
  clouds: { all: 40 },
  weather: [{ main: 'Clouds', description: 'scattered clouds', icon: '03d' }],
  timezone: 0,
  dt: 1700046000,
};

function buildSampleForecastPayload() {
  const nowSec = Math.floor(Date.now() / 1000);
  const items = [];
  // Create 5 future days with 12:00 UTC slots
  for (let day = 1; day <= 5; day++) {
    const dt = nowSec + day * 86400;
    items.push({
      dt,
      main: {
        temp: 15 + day,
        temp_min: 11 + day,
        temp_max: 18 + day,
        humidity: 60 + day,
      },
      wind: { speed: 3.2 + day * 0.2 },
      weather: [
        {
          main: day % 2 === 0 ? 'Rain' : 'Clear',
          description: day % 2 === 0 ? 'light rain' : 'clear sky',
          icon: day % 2 === 0 ? '10d' : '01d',
        },
      ],
    });
  }

  return {
    city: { name: 'London', country: 'GB', timezone: 0 },
    list: items,
  };
}

test('validateCityName rejects empty or overly long input', () => {
  assert.throws(() => weatherService.validateCityName(''), { statusCode: 400 });
  assert.throws(() => weatherService.validateCityName('   '), { statusCode: 400 });
  assert.throws(() => weatherService.validateCityName('a'.repeat(101)), { statusCode: 400 });
  assert.equal(weatherService.validateCityName('  Paris  '), 'Paris');
});

test('mapWeatherCategory maps OpenWeatherMap conditions accurately', () => {
  assert.equal(weatherService.mapWeatherCategory('Clear'), 'sunny');
  assert.equal(weatherService.mapWeatherCategory('Clouds'), 'cloudy');
  assert.equal(weatherService.mapWeatherCategory('Rain'), 'rainy');
  assert.equal(weatherService.mapWeatherCategory('Drizzle'), 'rainy');
  assert.equal(weatherService.mapWeatherCategory('Snow'), 'snowy');
  assert.equal(weatherService.mapWeatherCategory('Thunderstorm'), 'stormy');
  assert.equal(weatherService.mapWeatherCategory('Mist'), 'misty');
});

test('formatCurrentWeather formats metrics and icons correctly', () => {
  const formatted = weatherService.formatCurrentWeather(sampleCurrentPayload);
  assert.equal(formatted.city, 'London');
  assert.equal(formatted.country, 'GB');
  assert.equal(formatted.temperature, 15);
  assert.equal(formatted.feelsLike, 13);
  assert.equal(formatted.humidity, 72);
  assert.equal(formatted.pressure, 1015);
  assert.equal(formatted.windSpeed, 4.5);
  assert.equal(formatted.windSpeedKmh, 16);
  assert.equal(formatted.condition.category, 'cloudy');
  assert.equal(formatted.iconUrl, 'https://openweathermap.org/img/wn/03d@2x.png');
});

test('formatFiveDayForecast returns 5 daily forecast items', () => {
  const forecastPayload = buildSampleForecastPayload();
  const days = weatherService.formatFiveDayForecast(forecastPayload);
  assert.equal(days.length, 5);
  assert.ok(days[0].dayName);
  assert.ok(days[0].dateLabel);
  assert.ok(days[0].iconUrl.startsWith('https://openweathermap.org/img/wn/'));
});

test('fetchCompleteWeather handles success and API errors cleanly', async () => {
  const prevKey = process.env.OPENWEATHER_API_KEY;
  process.env.OPENWEATHER_API_KEY = 'test-api-key';

  try {
    const mockHttp = {
      async get(url) {
        if (url.endsWith('/weather')) {
          return { data: sampleCurrentPayload };
        }
        if (url.endsWith('/forecast')) {
          return { data: buildSampleForecastPayload() };
        }
        throw new Error(`Unexpected URL: ${url}`);
      },
    };

    const result = await weatherService.fetchCompleteWeather('London', mockHttp);
    assert.equal(result.current.city, 'London');
    assert.equal(result.forecast.length, 5);

    const notFoundHttp = {
      async get() {
        const err = new Error('Not Found');
        err.response = { status: 404, data: { message: 'city not found' } };
        throw err;
      },
    };

    await assert.rejects(
      () => weatherService.fetchCurrentWeather('InvalidCityXYZ', notFoundHttp),
      (err) => err.statusCode === 404 && err.code === 'CITY_NOT_FOUND'
    );

    const unauthorizedHttp = {
      async get() {
        const err = new Error('Unauthorized');
        err.response = { status: 401, data: { message: 'Invalid API key' } };
        throw err;
      },
    };

    await assert.rejects(
      () => weatherService.fetchCurrentWeather('London', unauthorizedHttp),
      (err) => err.statusCode === 401 && err.code === 'INVALID_API_KEY'
    );
  } finally {
    process.env.OPENWEATHER_API_KEY = prevKey;
  }
});

test('Express app serves static frontend and handles API routes', async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  t.after(() => server.close());

  // 1. Home page HTML
  const homeRes = await fetch(`${baseUrl}/`);
  assert.equal(homeRes.status, 200);
  const homeHtml = await homeRes.text();
  assert.match(homeHtml, /SkyCast Weather/);

  // 2. Static CSS & JS
  const cssRes = await fetch(`${baseUrl}/css/style.css`);
  assert.equal(cssRes.status, 200);
  const jsRes = await fetch(`${baseUrl}/js/app.js`);
  assert.equal(jsRes.status, 200);

  // 3. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.success, true);
  assert.equal(healthBody.status, 'ok');

  // 4. Empty city validation -> 400
  const emptyCityRes = await fetch(`${baseUrl}/api/weather?city=`);
  assert.equal(emptyCityRes.status, 400);
  const emptyCityBody = await emptyCityRes.json();
  assert.equal(emptyCityBody.success, false);
  assert.equal(emptyCityBody.error.code, 'INVALID_INPUT');

  // 5. Unknown API route -> 404
  const notFoundRes = await fetch(`${baseUrl}/api/nonexistent`);
  assert.equal(notFoundRes.status, 404);
  const notFoundBody = await notFoundRes.json();
  assert.equal(notFoundBody.success, false);
  assert.equal(notFoundBody.error.code, 'ROUTE_NOT_FOUND');

  // 6. Mocked weather route -> 200
  const originalFetchComplete = weatherService.fetchCompleteWeather;
  weatherService.fetchCompleteWeather = async () => ({
    current: weatherService.formatCurrentWeather(sampleCurrentPayload),
    forecast: weatherService.formatFiveDayForecast(buildSampleForecastPayload()),
  });

  try {
    const weatherRes = await fetch(`${baseUrl}/api/weather?city=London`);
    assert.equal(weatherRes.status, 200);
    const weatherBody = await weatherRes.json();
    assert.equal(weatherBody.success, true);
    assert.equal(weatherBody.data.current.city, 'London');
    assert.equal(weatherBody.data.forecast.length, 5);
  } finally {
    weatherService.fetchCompleteWeather = originalFetchComplete;
  }
});
