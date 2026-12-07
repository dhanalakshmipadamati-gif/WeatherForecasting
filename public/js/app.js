const RECENT_SEARCHES_KEY = 'skycast_recent_cities';
const MAX_RECENT_CITIES = 5;

const CONDITION_LABELS = {
  sunny: 'Sunny',
  cloudy: 'Cloudy',
  rainy: 'Rainy',
  snowy: 'Snowy',
  stormy: 'Stormy',
  misty: 'Misty',
};

// DOM Elements
const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const errorAlert = document.getElementById('errorAlert');
const errorMessage = document.getElementById('errorMessage');
const dismissErrorBtn = document.getElementById('dismissErrorBtn');
const loadingSpinner = document.getElementById('loadingSpinner');
const welcomeState = document.getElementById('welcomeState');
const weatherResults = document.getElementById('weatherResults');
const recentSearchesWrapper = document.getElementById('recentSearchesWrapper');
const recentSearchesList = document.getElementById('recentSearchesList');

// Current Weather Elements
const cityCountryEl = document.getElementById('cityCountry');
const currentDateTimeEl = document.getElementById('currentDateTime');
const weatherIconEl = document.getElementById('weatherIcon');
const currentTempEl = document.getElementById('currentTemp');
const conditionBadgeEl = document.getElementById('conditionBadge');
const weatherDescriptionEl = document.getElementById('weatherDescription');
const tempMaxEl = document.getElementById('tempMax');
const tempMinEl = document.getElementById('tempMin');
const feelsLikeEl = document.getElementById('feelsLike');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('windSpeed');
const windSpeedKmhEl = document.getElementById('windSpeedKmh');
const pressureEl = document.getElementById('pressure');
const sunriseTimeEl = document.getElementById('sunriseTime');
const sunsetTimeEl = document.getElementById('sunsetTime');
const visibilityEl = document.getElementById('visibility');
const forecastGridEl = document.getElementById('forecastGrid');

/**
 * Formats a Unix timestamp using the city's timezone offset into local time (e.g., "06:15 AM").
 */
function formatCityTime(unixSeconds, timezoneOffsetSeconds = 0) {
  if (!unixSeconds) return '--';
  const localDate = new Date((unixSeconds + timezoneOffsetSeconds) * 1000);
  return localDate.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

/**
 * Formats the current date and time at the searched city.
 */
function formatCityDateTime(timezoneOffsetSeconds = 0) {
  const nowUtcSeconds = Math.floor(Date.now() / 1000);
  const localDate = new Date((nowUtcSeconds + timezoneOffsetSeconds) * 1000);
  return localDate.toLocaleString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  });
}

/**
 * Updates the page background theme based on the weather condition category.
 */
function applyWeatherTheme(category) {
  const themeClasses = [
    'theme-default',
    'theme-sunny',
    'theme-cloudy',
    'theme-rainy',
    'theme-snowy',
    'theme-stormy',
    'theme-misty',
  ];
  document.body.classList.remove(...themeClasses);
  document.body.classList.add(`theme-${category || 'default'}`);
}

/**
 * Shows or hides the loading indicator.
 */
function setLoading(isLoading) {
  searchBtn.disabled = isLoading;
  if (isLoading) {
    loadingSpinner.classList.remove('d-none');
    hideError();
  } else {
    loadingSpinner.classList.add('d-none');
  }
}

/**
 * Displays an error alert to the user.
 */
function showError(message) {
  errorMessage.textContent = message;
  errorAlert.classList.remove('d-none');
  errorAlert.classList.add('d-flex');
}

/**
 * Hides the error alert.
 */
function hideError() {
  errorAlert.classList.add('d-none');
  errorAlert.classList.remove('d-flex');
}

/**
 * Reads recent cities from localStorage.
 */
function getRecentCities() {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Saves a city to recent searches in localStorage and updates chips.
 */
function saveRecentCity(cityName) {
  const normalized = cityName.trim();
  if (!normalized) return;

  const existing = getRecentCities().filter(
    (item) => item.toLowerCase() !== normalized.toLowerCase()
  );
  const updated = [normalized, ...existing].slice(0, MAX_RECENT_CITIES);

  try {
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }

  renderRecentCities();
}

/**
 * Renders recent city chips below the popular cities bar.
 */
function renderRecentCities() {
  const cities = getRecentCities();
  if (cities.length === 0) {
    recentSearchesWrapper.classList.add('d-none');
    return;
  }

  recentSearchesWrapper.classList.remove('d-none');
  recentSearchesList.innerHTML = '';

  cities.forEach((city) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-sm btn-outline-light city-chip recent-chip';
    btn.textContent = city;
    btn.addEventListener('click', () => {
      cityInput.value = city;
      searchWeather(city);
    });
    recentSearchesList.appendChild(btn);
  });
}

/**
 * Renders the current weather card with data returned from the backend API.
 */
function renderCurrentWeather(current) {
  const countrySuffix = current.country ? `, ${current.country}` : '';
  cityCountryEl.textContent = `${current.city}${countrySuffix}`;
  currentDateTimeEl.textContent = `Local time: ${formatCityDateTime(current.timezone)}`;

  weatherIconEl.src = current.iconUrl;
  weatherIconEl.alt = current.condition.description;
  currentTempEl.textContent = current.temperature;

  const category = current.condition.category;
  conditionBadgeEl.textContent = CONDITION_LABELS[category] || current.condition.main;
  weatherDescriptionEl.textContent = current.condition.description;

  tempMaxEl.textContent = `${current.tempMax}°C`;
  tempMinEl.textContent = `${current.tempMin}°C`;
  feelsLikeEl.textContent = `${current.feelsLike}°C`;
  humidityEl.textContent = `${current.humidity}%`;
  windSpeedEl.textContent = `${current.windSpeed} m/s`;
  windSpeedKmhEl.textContent = `${current.windSpeedKmh} km/h`;
  pressureEl.textContent = `${current.pressure} hPa`;

  sunriseTimeEl.textContent = formatCityTime(current.sunrise, current.timezone);
  sunsetTimeEl.textContent = formatCityTime(current.sunset, current.timezone);
  visibilityEl.textContent =
    current.visibilityKm !== null ? `${current.visibilityKm} km` : 'N/A';

  applyWeatherTheme(category);
}

/**
 * Escapes HTML special characters to prevent injection when rendering strings.
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Renders the 5-day forecast cards.
 */
function renderForecast(forecastList) {
  forecastGridEl.innerHTML = '';

  if (!Array.isArray(forecastList) || forecastList.length === 0) {
    forecastGridEl.innerHTML =
      '<div class="col-12"><p class="text-white-75 mb-0">5-day forecast data is currently unavailable.</p></div>';
    return;
  }

  forecastList.forEach((day) => {
    const col = document.createElement('div');
    col.className = 'col';

    const label = CONDITION_LABELS[day.condition.category] || day.condition.main;

    col.innerHTML = `
      <div class="forecast-card">
        <div class="fw-bold fs-6">${escapeHtml(day.dayName)}</div>
        <div class="small text-white-75 mb-2">${escapeHtml(day.dateLabel)}</div>
        <img
          src="${escapeHtml(day.iconUrl)}"
          alt="${escapeHtml(day.condition.description || label)}"
          class="forecast-icon mx-auto d-block"
        />
        <div class="fs-4 fw-bold mt-1">${escapeHtml(day.temperature)}°C</div>
        <div class="small text-white-75 mb-2">
          ${escapeHtml(day.tempMax)}° / ${escapeHtml(day.tempMin)}°C
        </div>
        <span class="badge rounded-pill condition-badge mb-2">${escapeHtml(label)}</span>
        <div class="small text-white-75 text-capitalize mb-2">${escapeHtml(day.condition.description)}</div>
        <div class="d-flex justify-content-center gap-3 small text-white-75 pt-2 border-top border-white-25">
          <span><i class="bi bi-droplet me-1"></i>${escapeHtml(day.humidity)}%</span>
          <span><i class="bi bi-wind me-1"></i>${escapeHtml(day.windSpeed)} m/s</span>
        </div>
      </div>
    `;

    forecastGridEl.appendChild(col);
  });
}

/**
 * Calls the Express backend API to fetch current weather and 5-day forecast.
 */
async function searchWeather(rawCity) {
  const city = (rawCity || '').trim();
  if (!city) {
    showError('Please enter a city name before searching.');
    cityInput.focus();
    return;
  }

  setLoading(true);

  try {
    const response = await fetch(`/api/weather?city=${encodeURIComponent(city)}`);
    const payload = await response.json();

    if (!response.ok || !payload.success) {
      const msg =
        payload?.error?.message || 'Could not fetch weather data for that city. Please try again.';
      throw new Error(msg);
    }

    const { current, forecast } = payload.data;
    renderCurrentWeather(current);
    renderForecast(forecast);

    welcomeState.classList.add('d-none');
    weatherResults.classList.remove('d-none');
    saveRecentCity(current.city);
  } catch (error) {
    showError(error.message || 'An unexpected error occurred.');
  } finally {
    setLoading(false);
  }
}

// Event Listeners
searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  searchWeather(cityInput.value);
});

dismissErrorBtn.addEventListener('click', hideError);

document.querySelectorAll('.city-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    const city = chip.getAttribute('data-city');
    cityInput.value = city;
    searchWeather(city);
  });
});

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
  renderRecentCities();
});
