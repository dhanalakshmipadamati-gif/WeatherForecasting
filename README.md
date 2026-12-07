# SkyCast — Weather Forecast Web Application

A full-stack, responsive **Weather Forecast Web Application** built with **Node.js**, **Express.js**, **HTML5**, **CSS3**, **JavaScript**, **Bootstrap 5**, and the **OpenWeatherMap API**.

## Features

- **Clean & Responsive Home Page**: Mobile-first Bootstrap 5 layout with glassmorphism cards and quick-pick city buttons.
- **City Weather Search**: Search any city worldwide by name (with Enter key support and recent search history saved in `localStorage`).
- **Current Weather Details**:
  - City name and country code
  - Current temperature in Celsius (`°C`), plus daily high/low
  - Weather condition badge & description (Sunny, Cloudy, Rainy, Snowy, Stormy, Misty) with dynamic background themes
  - Official OpenWeatherMap weather icons
  - Feels-like temperature, humidity (`%`), wind speed (`m/s` and `km/h`), atmospheric pressure (`hPa`), visibility, and sunrise/sunset times
- **5-Day Weather Forecast**: Aggregated daily outlook cards showing day, date, weather icon, condition, high/low temperatures, humidity, and wind speed.
- **Robust Error Handling**: Clear, user-friendly error messages for empty searches, invalid/non-existent city names (`404`), invalid or missing API keys (`401`/`500`), and network errors.
- **Secure API Key Management**: OpenWeatherMap API key is stored server-side in `.env` and never exposed to the browser.

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript, Bootstrap 5, Bootstrap Icons
- **Backend**: Node.js, Express.js, Axios, Dotenv
- **API**: [OpenWeatherMap Current Weather & 5-Day Forecast API](https://openweathermap.org/api)

## Project Structure

```text
weatherforcasting/
├── controllers/
│   └── weatherController.js   # Express route handlers for weather & health endpoints
├── middleware/
│   ├── WeatherApiError.js     # Custom error class with HTTP status & error code
│   └── errorHandler.js        # 404 & centralized JSON error middleware
├── public/
│   ├── css/
│   │   └── style.css          # Custom themes, glassmorphism cards & responsive styles
│   ├── js/
│   │   └── app.js             # Frontend DOM logic, fetch calls & recent searches
│   └── index.html             # Responsive home page & forecast UI
├── routes/
│   └── weatherRoutes.js       # Express API routes (/api/weather, /api/health)
├── services/
│   └── weatherService.js      # OpenWeatherMap API calls, formatting & error mapping
├── tests/
│   └── weather.test.js        # Unit & Express integration tests (node --test)
├── .env                       # Local environment variables (gitignored)
├── .env.example               # Template for environment variables
├── .gitignore
├── app.js                     # Express app configuration
├── package.json
├── README.md
└── server.js                  # Application entry point
```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/weather?city=London` | Fetch current weather and 5-day forecast for a city |
| `GET` | `/api/weather/current?city=London` | Fetch current weather only |
| `GET` | `/api/weather/forecast?city=London` | Fetch 5-day forecast only |
| `GET` | `/api/health` | Check server health and `.env` API key status |

## How to Run Locally in VS Code (Step-by-Step)

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [Visual Studio Code](https://code.visualstudio.com/)
- A free [OpenWeatherMap API Key](https://openweathermap.org/api)

### Step 1: Open the Project in VS Code
1. Open **VS Code**.
2. Go to **File > Open Folder...** and select the `weatherforcasting` folder.
3. Open the integrated terminal in VS Code using **Ctrl + `** (or **Terminal > New Terminal**).

### Step 2: Install Dependencies
Run the following command in the VS Code terminal:

```bash
npm install
```

### Step 3: Configure Your OpenWeatherMap API Key
1. Create an account at [OpenWeatherMap](https://home.openweathermap.org/users/sign_up) and generate an API key from the **API keys** tab. *(Note: new keys can take a few minutes to activate.)*
2. Open the `.env` file in the root directory (or copy `.env.example` to `.env`).
3. Replace `your_openweathermap_api_key_here` with your actual API key:

```env
OPENWEATHER_API_KEY=your_actual_api_key_here
PORT=3000
NODE_ENV=development
```

### Step 4: Start the Server
Run the application:

```bash
npm start
```

Or run with auto-reload during development:

```bash
npm run dev
```

You should see:

```text
Weather Forecast server running at http://localhost:3000
```

### Step 5: Open in Browser
Open your browser and visit:

```text
http://localhost:3000
```

Search for any city (e.g., `London`, `Mumbai`, `Tokyo`, `New York`) to see live weather and the 5-day forecast!

### Step 6: Run Automated Tests
To run the unit and integration test suite:

```bash
npm test
```

## License
MIT
