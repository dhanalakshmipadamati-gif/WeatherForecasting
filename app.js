const path = require('path');
const express = require('express');
const weatherRoutes = require('./routes/weatherRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Parse incoming JSON payloads
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files from the public directory
app.use(express.static(path.join(__dirname, 'public')));

// Mount API routes
app.use('/api', weatherRoutes);

// Fallback to index.html for root or non-API routes
app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Handle 404 for unknown API routes and centralized errors
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
